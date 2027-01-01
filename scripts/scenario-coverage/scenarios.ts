import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// 主規格（archive 後 change 內的 delta 已併入這裡）
export const SPEC_DIR = 'openspec/specs'
// 進行中的 change；實作期間把它們的 delta 套到主規格上，呈現 change 完成後的狀態
export const CHANGES_DIR = 'openspec/changes'

export type Scenario = {
  capability: string
  requirement: string
  scenario: string
  /** 對照表使用的唯一鍵。 */
  key: string
  /** 來自主規格，或被進行中 change 的 delta 新增／修改。 */
  source: 'spec' | 'change'
}

export const scenarioKey = (capability: string, requirement: string, scenario: string) =>
  `${capability} | ${requirement} | ${scenario}`

export type Requirement = { name: string; scenarios: string[]; source: Scenario['source'] }

type DeltaOp = 'ADDED' | 'MODIFIED' | 'REMOVED' | 'RENAMED'

/** 解析主規格，依出現順序回傳 Requirement 與其 Scenario 名稱。 */
export function parseRequirements(markdown: string, source: Scenario['source'] = 'spec'): Requirement[] {
  const requirements: Requirement[] = []
  for (const line of markdown.split('\n')) {
    const req = /^### Requirement:\s*(.+)$/.exec(line)
    if (req) {
      requirements.push({ name: req[1]!.trim(), scenarios: [], source })
      continue
    }
    const scenario = /^#### Scenario:\s*(.+)$/.exec(line)
    if (scenario && requirements.length > 0) requirements.at(-1)!.scenarios.push(scenario[1]!.trim())
  }
  return requirements
}

/** 解析 delta 檔，依操作分組。 */
export function parseDelta(markdown: string): {
  added: Requirement[]
  modified: Requirement[]
  removed: string[]
  renamed: Array<{ from: string; to: string }>
} {
  const sections: Record<DeltaOp, string[]> = { ADDED: [], MODIFIED: [], REMOVED: [], RENAMED: [] }
  let current: DeltaOp | null = null
  for (const line of markdown.split('\n')) {
    const header = /^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements\s*$/.exec(line)
    if (header) {
      current = header[1] as DeltaOp
      continue
    }
    if (/^## /.test(line)) {
      current = null
      continue
    }
    if (current) sections[current].push(line)
  }

  const renamed: Array<{ from: string; to: string }> = []
  let from: string | null = null
  for (const line of sections.RENAMED) {
    const m = /^\s*-\s*(FROM|TO):\s*`?###\s*Requirement:\s*(.+?)`?\s*$/.exec(line)
    if (!m) continue
    if (m[1] === 'FROM') from = m[2]!.trim()
    else if (from !== null) {
      renamed.push({ from, to: m[2]!.trim() })
      from = null
    }
  }

  return {
    added: parseRequirements(sections.ADDED.join('\n'), 'change'),
    modified: parseRequirements(sections.MODIFIED.join('\n'), 'change'),
    removed: parseRequirements(sections.REMOVED.join('\n')).map((r) => r.name),
    renamed,
  }
}

/** 依 openspec archive 的順序套用 delta：RENAMED → REMOVED → MODIFIED → ADDED。 */
export function applyDelta(base: readonly Requirement[], delta: ReturnType<typeof parseDelta>): Requirement[] {
  let result = base.map((r) => ({ ...r, scenarios: [...r.scenarios] }))
  for (const { from, to } of delta.renamed) {
    result = result.map((r) => (r.name === from ? { ...r, name: to, source: 'change' } : r))
  }
  const removed = new Set(delta.removed)
  result = result.filter((r) => !removed.has(r.name))
  for (const mod of delta.modified) {
    const index = result.findIndex((r) => r.name === mod.name)
    if (index >= 0) result[index] = mod
    else result.push(mod)
  }
  for (const add of delta.added) {
    const index = result.findIndex((r) => r.name === add.name)
    if (index >= 0) result[index] = add
    else result.push(add)
  }
  return result
}

const subdirs = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
    : []

/** 進行中（尚未 archive）的 change 名稱。 */
export function activeChanges(changesDir = CHANGES_DIR): string[] {
  return subdirs(changesDir).filter((name) => name !== 'archive')
}

/** 取出主規格的所有 Scenario，並依字母順序套用進行中 change 的 delta。 */
export function readScenarios(specDir = SPEC_DIR, changesDir = CHANGES_DIR): Scenario[] {
  const byCapability = new Map<string, Requirement[]>()
  for (const capability of subdirs(specDir)) {
    const file = join(specDir, capability, 'spec.md')
    if (existsSync(file)) byCapability.set(capability, parseRequirements(readFileSync(file, 'utf8')))
  }

  for (const change of activeChanges(changesDir)) {
    const deltaDir = join(changesDir, change, 'specs')
    for (const capability of subdirs(deltaDir)) {
      const file = join(deltaDir, capability, 'spec.md')
      if (!existsSync(file)) continue
      const delta = parseDelta(readFileSync(file, 'utf8'))
      byCapability.set(capability, applyDelta(byCapability.get(capability) ?? [], delta))
    }
  }

  return [...byCapability.keys()].sort().flatMap((capability) =>
    byCapability.get(capability)!.flatMap((req) =>
      req.scenarios.map((scenario) => ({
        capability,
        requirement: req.name,
        scenario,
        key: scenarioKey(capability, req.name, scenario),
        source: req.source,
      })),
    ),
  )
}

/** 收集測試檔裡所有 describe/it/test 的標題，用來確認對照表指到的測試真的存在。 */
export function readTestTitles(dirs = ['src', 'e2e', 'scripts']): Set<string> {
  const titles = new Set<string>()
  const pattern = /(?:describe|it|test)(?:\.each\([\s\S]*?\))?\(\s*'([^']+)'/g

  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(path)
        continue
      }
      if (!/\.(test|spec)\.tsx?$/.test(entry.name)) continue
      const source = readFileSync(path, 'utf8')
      for (const match of source.matchAll(pattern)) titles.add(match[1]!)
    }
  }
  dirs.forEach(walk)
  return titles
}

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// 主規格（archive 後 change 內的 delta 已併入這裡）
export const SPEC_DIR = 'openspec/specs'

export type Scenario = {
  capability: string
  requirement: string
  scenario: string
  /** 對照表使用的唯一鍵。 */
  key: string
}

export const scenarioKey = (capability: string, requirement: string, scenario: string) =>
  `${capability} | ${requirement} | ${scenario}`

/** 從 spec delta 取出所有 Requirement 與 Scenario。 */
export function readScenarios(specDir = SPEC_DIR): Scenario[] {
  const capabilities = readdirSync(specDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()

  const scenarios: Scenario[] = []
  for (const capability of capabilities) {
    const markdown = readFileSync(join(specDir, capability, 'spec.md'), 'utf8')
    let requirement = ''
    for (const line of markdown.split('\n')) {
      const req = /^### Requirement:\s*(.+)$/.exec(line)
      if (req) {
        requirement = req[1]!.trim()
        continue
      }
      const scenario = /^#### Scenario:\s*(.+)$/.exec(line)
      if (scenario) {
        const name = scenario[1]!.trim()
        scenarios.push({ capability, requirement, scenario: name, key: scenarioKey(capability, requirement, name) })
      }
    }
  }
  return scenarios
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

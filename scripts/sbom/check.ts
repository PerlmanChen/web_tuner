import {
  APPROVED_EXCEPTIONS,
  BLOCKED_HOSTS,
  BLOCKED_ORGS,
  BLOCKED_PACKAGES,
  BLOCKED_PATTERNS,
} from './blocklist.ts'

export type SbomComponent = {
  name?: string
  group?: string
  version?: string
  purl?: string
  publisher?: string
  author?: string
  supplier?: { name?: string; url?: string[] }
  externalReferences?: Array<{ url?: string; type?: string }>
}

export type Sbom = { components?: SbomComponent[] }

export type Finding = {
  component: string
  /** 命中的規則，例如 'name:antd' 或 'host:gitee.com'。 */
  rule: string
}

export type CheckResult = { pass: boolean; scanned: number; findings: Finding[]; exceptions: string[] }

/** CycloneDX 的 group 與 name 會分開，npm scope 要組回 @scope/name。 */
export function componentName(component: SbomComponent): string {
  const { group, name = '' } = component
  if (!group) return name
  return group.startsWith('@') ? `${group}/${name}` : `${group}/${name}`
}

const lower = (value: string) => value.toLowerCase()

function nameRule(name: string): string | null {
  const id = lower(name)
  for (const blocked of BLOCKED_PACKAGES) {
    const match = blocked.endsWith('/') ? id.startsWith(lower(blocked)) : id === lower(blocked)
    if (match) return `name:${blocked}`
  }
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(id)) return `pattern:${pattern.source}`
  }
  return null
}

function metadataRule(component: SbomComponent): string | null {
  const haystack = lower(
    [
      component.purl,
      component.publisher,
      component.author,
      component.supplier?.name,
      ...(component.supplier?.url ?? []),
      ...(component.externalReferences ?? []).map((ref) => ref.url ?? ''),
    ]
      .filter(Boolean)
      .join(' '),
  )

  for (const host of BLOCKED_HOSTS) {
    if (haystack.includes(lower(host))) return `host:${host}`
  }
  for (const org of BLOCKED_ORGS) {
    // 比對組織名稱時加上邊界，避免把 "santander" 這類字串誤判成 "san"。
    if (new RegExp(`(^|[^a-z0-9])${org}([^a-z0-9]|$)`).test(haystack)) return `org:${org}`
  }
  return null
}

/** 掃描 CycloneDX SBOM，回傳命中的元件。已核准的例外不列為違規。 */
export function checkSbom(sbom: Sbom): CheckResult {
  const components = sbom.components ?? []
  const findings: Finding[] = []
  const exceptions: string[] = []

  for (const component of components) {
    const name = componentName(component)
    if (!name) continue
    const label = component.version ? `${name}@${component.version}` : name

    if (APPROVED_EXCEPTIONS.includes(name)) {
      exceptions.push(label)
      continue
    }

    const rule = nameRule(name) ?? metadataRule(component)
    if (rule) findings.push({ component: label, rule })
  }

  return { pass: findings.length === 0, scanned: components.length, findings, exceptions }
}

/** 給 CI 與人看的報告文字。 */
export function formatResult(result: CheckResult): string {
  const lines = [
    `掃描元件：${result.scanned} 個`,
    result.exceptions.length > 0 ? `已核准例外：${result.exceptions.join('、')}` : '已核准例外：無',
  ]
  if (result.findings.length > 0) {
    lines.push('命中項目：')
    for (const finding of result.findings) lines.push(`  - ${finding.component}（${finding.rule}）`)
  }
  lines.push(`SBOM China-origin check: ${result.pass ? 'PASS' : 'FAIL'}`)
  return lines.join('\n')
}

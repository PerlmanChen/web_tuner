import { type Coverage, SCENARIO_COVERAGE } from './mapping.ts'
import type { Scenario } from './scenarios.ts'

/** 測試報告的核心：解析測試結果、對照 Scenario、判定實測回歸，不碰檔案系統，方便測試。 */

export type Status = 'passed' | 'failed' | 'missing'
export type TestResult = { title: string; status: Status; source: string; file?: string }

/** 必要的實測回歸測試檔；任一檔缺席、有失敗或有被略過的測試，報告就判定失敗。 */
export const FIELD_SUITES = [
  'src/dsp/field.required.test.ts',
  'src/dsp/field.pizzicato.test.ts',
  'src/dsp/field.bowed.test.ts',
] as const

type VitestJson = {
  testResults?: Array<{ name?: string; assertionResults?: Array<{ title?: string; status?: string }> }>
}

export function parseVitest(json: VitestJson): TestResult[] {
  return (json.testResults ?? []).flatMap((suite) =>
    (suite.assertionResults ?? []).map((t) => ({
      title: t.title ?? '',
      status: (t.status === 'passed' ? 'passed' : t.status === 'failed' ? 'failed' : 'missing') as Status,
      source: 'unit',
      file: suite.name,
    })),
  )
}

type PlaywrightSuite = { title?: string; suites?: PlaywrightSuite[]; specs?: Array<{ title?: string; ok?: boolean }> }

export function parsePlaywright(json: { suites?: PlaywrightSuite[] }, source: string): TestResult[] {
  const out: TestResult[] = []
  const walk = (suite: PlaywrightSuite) => {
    for (const spec of suite.specs ?? []) out.push({ title: spec.title ?? '', status: spec.ok ? 'passed' : 'failed', source })
    for (const child of suite.suites ?? []) walk(child)
  }
  for (const suite of json.suites ?? []) walk(suite)
  return out
}

/** it.each 的標題含 %s、%f 這類 placeholder，實際執行時會被代入，比對時要放寬。 */
export function titleMatcher(template: string): RegExp {
  const escaped = template.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^${escaped.replace(/%[sdifjo#%]/g, '.*')}$`)
}

export type ScenarioRow = {
  scenario: Scenario
  status: 'PASS' | 'FAIL' | 'NOT RUN' | 'PENDING'
  passedCount: number
  failed: string[]
  coverage: Coverage
}

export function scenarioRow(
  scenario: Scenario,
  results: readonly TestResult[],
  mapping: Readonly<Record<string, Coverage>> = SCENARIO_COVERAGE,
): ScenarioRow {
  const coverage = mapping[scenario.key] ?? {}
  const matched = (coverage.tests ?? []).map((template) => {
    const matcher = titleMatcher(template)
    return { template, runs: results.filter((r) => matcher.test(r.title)) }
  })
  const failed = matched.filter((m) => m.runs.some((r) => r.status === 'failed')).map((m) => m.template)
  const missing = matched.filter((m) => m.runs.length === 0)
  const passedCount = matched.reduce((n, m) => n + m.runs.filter((r) => r.status === 'passed').length, 0)

  let status: ScenarioRow['status'] = 'PASS'
  if (coverage.pending) status = 'PENDING'
  else if (failed.length > 0) status = 'FAIL'
  else if (matched.length > 0 && missing.length === matched.length) status = 'NOT RUN'
  else if (matched.length === 0 && !coverage.scripts?.length) status = 'NOT RUN'

  return { scenario, status, passedCount, failed, coverage }
}

export type FieldRow = { suite: string; total: number; passed: number; failed: number; skipped: number; ok: boolean }

export function fieldRows(results: readonly TestResult[], suites: readonly string[] = FIELD_SUITES): FieldRow[] {
  return suites.map((suite) => {
    const runs = results.filter((r) => r.file?.endsWith(suite))
    const failed = runs.filter((r) => r.status === 'failed').length
    const skipped = runs.filter((r) => r.status === 'missing').length
    return {
      suite,
      total: runs.length,
      passed: runs.filter((r) => r.status === 'passed').length,
      failed,
      skipped,
      ok: runs.length > 0 && failed === 0 && skipped === 0,
    }
  })
}

export type Report = {
  markdown: string
  passed: number
  failed: number
  notRun: number
  pending: number
  fieldOk: boolean
  field: FieldRow[]
  /** 0 代表全部通過；有 Scenario 失敗、未執行、待實作，或實測回歸失敗時為 1。 */
  exitCode: 0 | 1
}

export function buildReport(options: {
  changeId: string
  scenarios: readonly Scenario[]
  results: readonly TestResult[]
  generatedAt: Date
  mapping?: Readonly<Record<string, Coverage>>
}): Report {
  const { changeId, scenarios, results, generatedAt, mapping } = options
  const rows = scenarios.map((scenario) => scenarioRow(scenario, results, mapping))
  const passed = rows.filter((r) => r.status === 'PASS').length
  const failedRows = rows.filter((r) => r.status === 'FAIL')
  const notRun = rows.filter((r) => r.status === 'NOT RUN')
  const pending = rows.filter((r) => r.status === 'PENDING')
  const field = fieldRows(results)
  const fieldOk = field.every((f) => f.ok)
  const count = (source: string) => results.filter((r) => r.source === source).length

  const lines = [
    `# 測試報告：${changeId}`,
    '',
    `- 產生時間：${generatedAt.toLocaleString('zh-TW', { timeZoneName: 'short' })}`,
    `- Scenario 總數：${scenarios.length}`,
    `- 通過：${passed}、失敗：${failedRows.length}、未執行：${notRun.length}、待實作：${pending.length}`,
    `- 實測回歸：${fieldOk ? 'PASS' : 'FAIL'}（${field.reduce((n, f) => n + f.passed, 0)} 項通過）`,
    `- 測試結果來源：unit ${count('unit')} 項、e2e ${count('e2e')} 項、PWA ${count('pwa')} 項`,
    '',
  ]

  let capability = ''
  for (const row of rows) {
    if (row.scenario.capability !== capability) {
      capability = row.scenario.capability
      lines.push(`## ${capability}`, '', '| Requirement | Scenario | 驗證方式 | 通過測試數 | 狀態 |', '| --- | --- | --- | --- | --- |')
    }
    const how = [
      row.coverage.tests?.length ? `測試：${row.coverage.tests.map((t) => `\`${t}\``).join('、')}` : '',
      row.coverage.scripts?.length ? `指令：${row.coverage.scripts.map((s) => `\`${s}\``).join('、')}` : '',
      row.coverage.manual ? `人工：${row.coverage.manual}` : '',
      row.coverage.pending ? `待實作：task ${row.coverage.pending}` : '',
    ]
      .filter(Boolean)
      .join('<br>')
    lines.push(`| ${row.scenario.requirement} | ${row.scenario.scenario} | ${how} | ${row.passedCount} | ${row.status} |`)
  }
  lines.push('')

  if (failedRows.length > 0) {
    lines.push('## 失敗細節', '')
    for (const row of failedRows) for (const template of row.failed) lines.push(`- ${row.scenario.key} → \`${template}\``)
    lines.push('')
  }

  lines.push('## 實測回歸（必要）', '', '| 測試檔 | 測試數 | 通過 | 失敗 | 略過 | 狀態 |', '| --- | --- | --- | --- | --- | --- |')
  for (const f of field) {
    const status = f.ok ? 'PASS' : f.total === 0 ? 'FAIL（未執行）' : 'FAIL'
    lines.push(`| \`${f.suite}\` | ${f.total} | ${f.passed} | ${f.failed} | ${f.skipped} | ${status} |`)
  }
  lines.push('')

  const manual = rows.filter((r) => r.coverage.manual)
  if (manual.length > 0) {
    lines.push('## 需人工驗證的項目', '')
    for (const row of manual) lines.push(`- ${row.scenario.key}：${row.coverage.manual}`)
    lines.push('')
  }

  return {
    markdown: lines.join('\n'),
    passed,
    failed: failedRows.length,
    notRun: notRun.length,
    pending: pending.length,
    fieldOk,
    field,
    exitCode: failedRows.length === 0 && notRun.length === 0 && pending.length === 0 && fieldOk ? 0 : 1,
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

/** 報告檔名用的時間戳記：YYYY-MM-DD_HHMM。 */
export const stamp = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`

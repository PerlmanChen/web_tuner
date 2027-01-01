import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { SCENARIO_COVERAGE } from './mapping.ts'
import { readScenarios, type Scenario } from './scenarios.ts'

/**
 * 產生 spec Scenario 對照測試結果的報告。
 * 用法：node scripts/scenario-coverage/report.ts <vitest.json> <playwright.json> [playwright-pwa.json]
 */

type Status = 'passed' | 'failed' | 'missing'
type TestResult = { title: string; status: Status; source: string; file?: string }

const REPORT_DIR = 'test-reports'
const CHANGE_ID = 'add-instrument-tuner'

const pad = (n: number) => String(n).padStart(2, '0')
const stamp = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`

/** it.each 的標題含 %s、%f 這類 placeholder，實際執行時會被代入，比對時要放寬。 */
function titleMatcher(template: string): RegExp {
  const escaped = template.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^${escaped.replace(/%[sdifjo#%]/g, '.*')}$`)
}

type VitestJson = {
  testResults?: Array<{ name?: string; assertionResults?: Array<{ title?: string; status?: string }> }>
}

function readVitest(file: string): TestResult[] {
  const json = JSON.parse(readFileSync(file, 'utf8')) as VitestJson
  return (json.testResults ?? []).flatMap((suite) =>
    (suite.assertionResults ?? []).map((t) => ({
      title: t.title ?? '',
      status: (t.status === 'passed' ? 'passed' : t.status === 'failed' ? 'failed' : 'missing') as Status,
      source: 'unit',
      file: suite.name,
    })),
  )
}

type PlaywrightJson = {
  suites?: PlaywrightSuite[]
}
type PlaywrightSuite = {
  title?: string
  suites?: PlaywrightSuite[]
  specs?: Array<{ title?: string; ok?: boolean }>
}

function readPlaywright(file: string, source: string): TestResult[] {
  const json = JSON.parse(readFileSync(file, 'utf8')) as PlaywrightJson
  const out: TestResult[] = []
  const walk = (suite: PlaywrightSuite) => {
    for (const spec of suite.specs ?? []) {
      out.push({ title: spec.title ?? '', status: spec.ok ? 'passed' : 'failed', source })
    }
    for (const child of suite.suites ?? []) walk(child)
  }
  for (const suite of json.suites ?? []) walk(suite)
  return out
}

function lookup(results: TestResult[], template: string): TestResult[] {
  const matcher = titleMatcher(template)
  return results.filter((r) => matcher.test(r.title))
}

function scenarioStatus(scenario: Scenario, results: TestResult[]) {
  const coverage = SCENARIO_COVERAGE[scenario.key] ?? {}
  const matched = (coverage.tests ?? []).map((template) => ({ template, runs: lookup(results, template) }))
  const failed = matched.filter((m) => m.runs.some((r) => r.status === 'failed'))
  const missing = matched.filter((m) => m.runs.length === 0)
  const passedCount = matched.reduce((n, m) => n + m.runs.filter((r) => r.status === 'passed').length, 0)

  let status: 'PASS' | 'FAIL' | 'NOT RUN' = 'PASS'
  if (failed.length > 0) status = 'FAIL'
  else if (matched.length > 0 && missing.length === matched.length) status = 'NOT RUN'
  else if (matched.length === 0 && !coverage.scripts?.length) status = 'NOT RUN'

  const sources = new Set(matched.flatMap((m) => m.runs.map((r) => r.source)))
  return { coverage, status, passedCount, failed, missing, sources: [...sources] }
}

const files = process.argv.slice(2)
if (files.length < 2) {
  console.error('用法：node scripts/scenario-coverage/report.ts <vitest.json> <playwright.json> [playwright-pwa.json]')
  process.exit(2)
}

const [vitestFile, e2eFile, pwaFile] = files
const results = [
  ...readVitest(vitestFile!),
  ...readPlaywright(e2eFile!, 'e2e'),
  ...(pwaFile ? readPlaywright(pwaFile, 'pwa') : []),
]

const scenarios = readScenarios()
const rows = scenarios.map((scenario) => ({ scenario, ...scenarioStatus(scenario, results) }))
const passed = rows.filter((r) => r.status === 'PASS').length
const failedRows = rows.filter((r) => r.status === 'FAIL')
const notRun = rows.filter((r) => r.status === 'NOT RUN')

/** 必要的實測回歸測試檔；任一檔缺席、有失敗或有被略過的測試，報告就判定失敗。 */
const FIELD_SUITES = ['src/dsp/field.required.test.ts', 'src/dsp/field.pizzicato.test.ts', 'src/dsp/field.bowed.test.ts']
const field = FIELD_SUITES.map((suite) => {
  const runs = results.filter((r) => r.file?.endsWith(suite))
  return {
    suite,
    total: runs.length,
    passed: runs.filter((r) => r.status === 'passed').length,
    failed: runs.filter((r) => r.status === 'failed').length,
    skipped: runs.filter((r) => r.status === 'missing').length,
  }
})
const fieldOk = field.every((f) => f.total > 0 && f.failed === 0 && f.skipped === 0)

const started = new Date()
const lines = [
  `# 測試報告：${CHANGE_ID}`,
  '',
  `- 產生時間：${started.toLocaleString('zh-TW', { timeZoneName: 'short' })}`,
  `- Scenario 總數：${scenarios.length}`,
  `- 通過：${passed}、失敗：${failedRows.length}、未執行：${notRun.length}`,
  `- 實測回歸：${fieldOk ? 'PASS' : 'FAIL'}（${field.reduce((n, f) => n + f.passed, 0)} 項通過）`,
  `- 測試結果來源：unit ${results.filter((r) => r.source === 'unit').length} 項、e2e ${
    results.filter((r) => r.source === 'e2e').length
  } 項、PWA ${results.filter((r) => r.source === 'pwa').length} 項`,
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
  ]
    .filter(Boolean)
    .join('<br>')
  lines.push(
    `| ${row.scenario.requirement} | ${row.scenario.scenario} | ${how} | ${row.passedCount} | ${row.status} |`,
  )
}
lines.push('')

if (failedRows.length > 0) {
  lines.push('## 失敗細節', '')
  for (const row of failedRows) {
    for (const item of row.failed) lines.push(`- ${row.scenario.key} → \`${item.template}\``)
  }
  lines.push('')
}

lines.push('## 實測回歸（必要）', '', '| 測試檔 | 測試數 | 通過 | 失敗 | 略過 | 狀態 |', '| --- | --- | --- | --- | --- | --- |')
for (const f of field) {
  const ok = f.total > 0 && f.failed === 0 && f.skipped === 0
  lines.push(`| \`${f.suite}\` | ${f.total} | ${f.passed} | ${f.failed} | ${f.skipped} | ${ok ? 'PASS' : f.total === 0 ? 'FAIL（未執行）' : 'FAIL'} |`)
}
lines.push('')

const manual = rows.filter((r) => r.coverage.manual)
if (manual.length > 0) {
  lines.push('## 需人工驗證的項目（tasks.md 9.2）', '')
  for (const row of manual) lines.push(`- ${row.scenario.key}：${row.coverage.manual}`)
  lines.push('')
}

mkdirSync(REPORT_DIR, { recursive: true })
const file = `${REPORT_DIR}/${stamp(started)}_${CHANGE_ID}.md`
writeFileSync(file, lines.join('\n'))
console.log(`測試報告：${file}`)
console.log(`Scenario 通過 ${passed}/${scenarios.length}，失敗 ${failedRows.length}，未執行 ${notRun.length}`)
console.log(`實測回歸：${fieldOk ? 'PASS' : 'FAIL'}（${field.map((f) => `${f.suite.split('/').pop()} ${f.passed}/${f.total}`).join('、')}）`)
process.exit(failedRows.length === 0 && notRun.length === 0 && fieldOk ? 0 : 1)

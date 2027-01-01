import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { buildReport, parsePlaywright, parseVitest, stamp } from './build.ts'
import { activeChanges, readScenarios } from './scenarios.ts'

/**
 * 產生 spec Scenario 對照測試結果的報告。邏輯在 build.ts，這裡只負責讀寫檔案。
 * 用法：node scripts/scenario-coverage/report.ts <vitest.json> <playwright.json> [playwright-pwa.json]
 */
const REPORT_DIR = 'test-reports'
// 報告名稱：進行中的 change；沒有進行中的 change 時以主規格為名
const CHANGE_ID = activeChanges().join('+') || 'specs'

const [vitestFile, e2eFile, pwaFile] = process.argv.slice(2)
if (!vitestFile || !e2eFile) {
  console.error('用法：node scripts/scenario-coverage/report.ts <vitest.json> <playwright.json> [playwright-pwa.json]')
  process.exit(2)
}

const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
const results = [
  ...parseVitest(read(vitestFile)),
  ...parsePlaywright(read(e2eFile), 'e2e'),
  ...(pwaFile ? parsePlaywright(read(pwaFile), 'pwa') : []),
]

const generatedAt = new Date()
const scenarios = readScenarios()
const report = buildReport({ changeId: CHANGE_ID, scenarios, results, generatedAt })

mkdirSync(REPORT_DIR, { recursive: true })
const file = `${REPORT_DIR}/${stamp(generatedAt)}_${CHANGE_ID}.md`
writeFileSync(file, report.markdown)
console.log(`測試報告：${file}`)
console.log(
  `Scenario 通過 ${report.passed}/${scenarios.length}，失敗 ${report.failed}，未執行 ${report.notRun}，待實作 ${report.pending}`,
)
console.log(
  `實測回歸：${report.fieldOk ? 'PASS' : 'FAIL'}（${report.field
    .map((f) => `${f.suite.split('/').pop()} ${f.passed}/${f.total}`)
    .join('、')}）`,
)
process.exit(report.exitCode)

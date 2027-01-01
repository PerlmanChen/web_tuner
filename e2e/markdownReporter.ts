import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter'

const REPORT_DIR = 'test-reports'
const SHOT_DIR = join(REPORT_DIR, 'screenshots')

const STATUS_TEXT: Record<string, string> = {
  passed: '通過',
  failed: '失敗',
  timedOut: '逾時',
  skipped: '略過',
  interrupted: '中斷',
}

const pad = (n: number) => String(n).padStart(2, '0')

/** 去掉路徑不安全的字元，保留中文與英數。 */
const safeName = (s: string) => s.replace(/[^\p{L}\p{N}._-]+/gu, '_')

/** 表格寬度有限，截圖縮到這個寬度才看得清楚又不撐破版面。 */
const SHOT_WIDTH = 320

/**
 * 截圖直接嵌在案例同一列。用 HTML img 而非 `![]()`，因為 markdown 圖片語法
 * 無法限制寬度，1280px 的截圖會把表格撐爆。
 */
function cell(shots: Shot[]): string {
  if (shots.length === 0) return '-'
  return shots
    .map((s) => `<img src="${s.path}" alt="${s.label}" width="${SHOT_WIDTH}" title="${s.label}">`)
    .join(' ')
}

function stamp(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`
}

type Shot = { label: string; path: string }
type Row = {
  title: string
  project: string
  status: string
  ms: number
  shots: Shot[]
  error?: string
  /** 用來讓報告順序與原始檔一致，而非依平行執行的完成順序。 */
  sortKey: string
}

/** 產出 test-reports/YYYY-MM-DD_HHMM_<name>.md，列出每個案例與對應截圖。 */
export default class MarkdownReporter implements Reporter {
  private rows: Row[] = []
  private readonly started = new Date()
  private readonly name = process.env.REPORT_NAME ?? 'e2e'

  onTestEnd(test: TestCase, result: TestResult) {
    mkdirSync(SHOT_DIR, { recursive: true })
    const project = test.parent.project()?.name ?? ''
    const shots = result.attachments
      .filter((a) => a.contentType === 'image/png' && a.path)
      .map((a) => {
        const file = safeName(`${this.name}_${project}_${a.name}`) + '.png'
        const target = join(SHOT_DIR, file)
        copyFileSync(a.path!, target)
        return { label: a.name, path: relative(REPORT_DIR, target) }
      })
    this.rows.push({
      title: test.titlePath().slice(3).join(' › '),
      project,
      status: result.status,
      ms: result.duration,
      shots,
      error: result.error?.message?.split('\n')[0],
      sortKey: `${test.location.file}:${String(test.location.line).padStart(5, '0')}:${project}`,
    })
  }

  onEnd(result: FullResult) {
    mkdirSync(REPORT_DIR, { recursive: true })
    this.rows.sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    const passed = this.rows.filter((r) => r.status === 'passed').length
    const lines = [
      `# E2E 測試報告：${this.name}`,
      '',
      `- 執行時間：${this.started.toLocaleString('zh-TW', { timeZoneName: 'short' })}`,
      `- 結果：**${STATUS_TEXT[result.status] ?? result.status}**（${this.rows.length} 個案例中 ${passed} 個通過）`,
      '',
      '| 案例 | 執行環境 | 結果 | 耗時 | 截圖 |',
      '| --- | --- | --- | --- | --- |',
      ...this.rows.map(
        (r) =>
          `| ${r.title} | ${r.project} | ${r.status === 'passed' ? 'PASS' : `FAIL（${STATUS_TEXT[r.status] ?? r.status}）`} | ${r.ms} ms | ${cell(r.shots)} |`,
      ),
      '',
      ...(this.rows.some((r) => r.error) ? ['## 失敗細節', ''] : []),
      ...this.rows.filter((r) => r.error).map((r) => `- **${r.title}**：${r.error}`),
      ...(this.rows.some((r) => r.error) ? [''] : []),
    ]
    const file = join(REPORT_DIR, `${stamp(this.started)}_${this.name}.md`)
    writeFileSync(file, lines.join('\n'))
    console.log(`測試報告：${file}`)
  }

}

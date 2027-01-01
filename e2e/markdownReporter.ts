import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter'

const REPORT_DIR = 'test-reports'
const SHOT_DIR = join(REPORT_DIR, 'screenshots')

const pad = (n: number) => String(n).padStart(2, '0')

function stamp(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`
}

type Row = { title: string; project: string; status: string; ms: number; shots: string[]; error?: string }

/** Writes test-reports/YYYY-MM-DD_HHMM_<name>.md listing each case with its screenshots. */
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
        const file = `${this.name}_${project}_${a.name}.png`.replace(/[^\w.-]+/g, '_')
        const target = join(SHOT_DIR, file)
        copyFileSync(a.path!, target)
        return relative(REPORT_DIR, target)
      })
    this.rows.push({
      title: test.titlePath().slice(3).join(' › '),
      project,
      status: result.status,
      ms: result.duration,
      shots,
      error: result.error?.message?.split('\n')[0],
    })
  }

  onEnd(result: FullResult) {
    mkdirSync(REPORT_DIR, { recursive: true })
    const passed = this.rows.filter((r) => r.status === 'passed').length
    const lines = [
      `# E2E report: ${this.name}`,
      '',
      `- Run: ${this.started.toISOString()}`,
      `- Result: **${result.status}** (${passed}/${this.rows.length} passed)`,
      '',
      '| Case | Project | Status | Time | Screenshots |',
      '| --- | --- | --- | --- | --- |',
      ...this.rows.map(
        (r) =>
          `| ${r.title} | ${r.project} | ${r.status === 'passed' ? 'PASS' : `FAIL (${r.status})`} | ${r.ms} ms | ${
            r.shots.map((s) => `[${basename(s)}](${s})`).join('<br>') || '-'
          } |`,
      ),
      '',
      ...this.rows.filter((r) => r.error).map((r) => `- **${r.title}**: ${r.error}`),
      '',
    ]
    const file = join(REPORT_DIR, `${stamp(this.started)}_${this.name}.md`)
    writeFileSync(file, lines.join('\n'))
    console.log(`Markdown report: ${file}`)
  }
}

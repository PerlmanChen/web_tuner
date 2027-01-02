import { buildReport, FIELD_SUITES, fieldRows, parsePlaywright, parseVitest, stamp, titleMatcher, type TestResult } from './build.ts'
import { SCENARIO_COVERAGE } from './mapping.ts'
import { readScenarios } from './scenarios.ts'

const allScenarios = readScenarios()
// 待實作的 Scenario 另外測；其餘用來驗證「全部通過」的情況
const scenarios = allScenarios.filter((s) => !SCENARIO_COVERAGE[s.key]?.pending)
const generatedAt = new Date(2027, 0, 1, 9, 5)

/** 依對照表產生「全部通過」的測試結果，再加上每個實測測試檔一筆。 */
function allPassing(): TestResult[] {
  const titles = new Set(Object.values(SCENARIO_COVERAGE).flatMap((c) => c.tests ?? []))
  const results: TestResult[] = [...titles].map((title) => ({
    title: title.replace(/%[sdifjo#%]/g, 'x'),
    status: 'passed',
    source: 'unit',
  }))
  for (const suite of FIELD_SUITES) results.push({ title: 'field', status: 'passed', source: 'unit', file: `/repo/${suite}` })
  return results
}

const build = (results: TestResult[]) => buildReport({ changeId: 'demo', scenarios, results, generatedAt })

describe('parseVitest', () => {
  it('轉換 vitest JSON，保留檔名並把非通過或失敗的狀態視為略過', () => {
    const results = parseVitest({
      testResults: [
        {
          name: '/repo/a.test.ts',
          assertionResults: [
            { title: 'ok', status: 'passed' },
            { title: 'bad', status: 'failed' },
            { title: 'skip', status: 'skipped' },
          ],
        },
        {},
      ],
    })
    expect(results).toEqual([
      { title: 'ok', status: 'passed', source: 'unit', file: '/repo/a.test.ts' },
      { title: 'bad', status: 'failed', source: 'unit', file: '/repo/a.test.ts' },
      { title: 'skip', status: 'missing', source: 'unit', file: '/repo/a.test.ts' },
    ])
    expect(parseVitest({})).toEqual([])
  })
})

describe('parsePlaywright', () => {
  it('展開巢狀 suite，以 ok 判定通過', () => {
    const results = parsePlaywright(
      { suites: [{ specs: [{ title: 'a', ok: true }], suites: [{ specs: [{ title: 'b', ok: false }, {}] }] }] },
      'e2e',
    )
    expect(results).toEqual([
      { title: 'a', status: 'passed', source: 'e2e' },
      { title: 'b', status: 'failed', source: 'e2e' },
      { title: '', status: 'failed', source: 'e2e' },
    ])
    expect(parsePlaywright({}, 'pwa')).toEqual([])
  })
})

describe('titleMatcher', () => {
  it('把 it.each 的 placeholder 當成萬用字元，其餘字元照字面比對', () => {
    expect(titleMatcher('偵測 %f Hz sine').test('偵測 440 Hz sine')).toBe(true)
    expect(titleMatcher('a.b (c)').test('a.b (c)')).toBe(true)
    expect(titleMatcher('a.b').test('axb')).toBe(false)
  })
})

describe('fieldRows', () => {
  it('缺席、失敗或略過都判定為不通過', () => {
    const rows = fieldRows(
      [
        { title: 'x', status: 'passed', source: 'unit', file: '/r/one.test.ts' },
        { title: 'y', status: 'failed', source: 'unit', file: '/r/two.test.ts' },
        { title: 'z', status: 'missing', source: 'unit', file: '/r/three.test.ts' },
      ],
      ['one.test.ts', 'two.test.ts', 'three.test.ts', 'four.test.ts'],
    )
    expect(rows.map((r) => r.ok)).toEqual([true, false, false, false])
    expect(rows[3]).toMatchObject({ total: 0, passed: 0 })
  })
})

describe('buildReport', () => {
  it('全部通過時 exit code 為 0，並列出每個 capability 與實測回歸', () => {
    const report = build(allPassing())
    expect(report).toMatchObject({ passed: scenarios.length, failed: 0, notRun: 0, fieldOk: true, exitCode: 0 })
    expect(report.markdown).toContain('# 測試報告：demo')
    expect(report.markdown).toContain('## pitch-detection')
    expect(report.markdown).toContain('## 實測回歸（必要）')
    expect(report.markdown).toContain('- 實測回歸：PASS')
    expect(report.markdown).not.toContain('## 失敗細節')
  })

  it('有測試失敗時列出失敗細節並回傳 1', () => {
    const results = allPassing()
    const target = results.find((r) => r.title === '440 Hz 回報 A4 偏差 0 cents')!
    target.status = 'failed'
    const report = build(results)
    expect(report.failed).toBeGreaterThan(0)
    expect(report.exitCode).toBe(1)
    expect(report.markdown).toContain('## 失敗細節')
    expect(report.markdown).toContain('`440 Hz 回報 A4 偏差 0 cents`')
  })

  it('對應的測試都沒有執行時判定為未執行並回傳 1', () => {
    const report = build(allPassing().filter((r) => r.title !== '寬頻雜訊回傳 null'))
    expect(report.notRun).toBe(1)
    expect(report.exitCode).toBe(1)
  })

  it('有待實作的 Scenario 時列出負責的 task 並回傳 1', () => {
    const scenario = { capability: 'demo', requirement: '甲', scenario: '甲一', key: 'demo | 甲 | 甲一', source: 'change' as const }
    const report = buildReport({
      changeId: 'demo',
      scenarios: [scenario],
      results: allPassing(),
      generatedAt,
      mapping: { [scenario.key]: { pending: '4.1' } },
    })
    expect(report).toMatchObject({ pending: 1, passed: 0, exitCode: 1 })
    expect(report.markdown).toContain('待實作：task 4.1')
    expect(report.markdown).toContain('| 甲 | 甲一 | 待實作：task 4.1 | 0 | PENDING |')
  })

  it('缺少實測測試檔時判定實測回歸失敗並回傳 1', () => {
    const report = build(allPassing().filter((r) => !r.file?.endsWith('field.bowed.test.ts')))
    expect(report.fieldOk).toBe(false)
    expect(report.exitCode).toBe(1)
    expect(report.markdown).toContain('FAIL（未執行）')
    expect(report.markdown).toContain('- 實測回歸：FAIL')
  })

  it('實測測試有失敗時標為 FAIL', () => {
    const results = allPassing()
    results.push({ title: 'broken', status: 'failed', source: 'unit', file: '/repo/src/dsp/field.bowed.test.ts' })
    const report = build(results)
    expect(report.fieldOk).toBe(false)
    expect(report.markdown).toMatch(/field\.bowed\.test\.ts` \| 2 \| 1 \| 1 \| 0 \| FAIL \|/)
  })

  it('列出驗證方式中的指令與人工項目', () => {
    const report = build(allPassing())
    expect(report.markdown).toContain('指令：`pnpm run sbom:verify`')
    expect(report.markdown).toContain('## 需人工驗證的項目')
  })

  it('統計各來源的測試數', () => {
    const results: TestResult[] = [
      ...allPassing(),
      { title: 'e', status: 'passed', source: 'e2e' },
      { title: 'p', status: 'passed', source: 'pwa' },
    ]
    expect(build(results).markdown).toMatch(/e2e 1 項、PWA 1 項/)
  })
})

describe('stamp', () => {
  it('格式為 YYYY-MM-DD_HHMM', () => {
    expect(stamp(generatedAt)).toBe('2027-01-01_0905')
  })
})

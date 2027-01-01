import { SCENARIO_COVERAGE } from './mapping.ts'
import { readScenarios, readTestTitles } from './scenarios.ts'

const scenarios = readScenarios()
const titles = readTestTitles()

describe('spec Scenario 覆蓋率', () => {
  it('讀得到所有 spec delta 的 Scenario', () => {
    expect(scenarios.length).toBeGreaterThan(60)
    expect(new Set(scenarios.map((s) => s.capability))).toEqual(
      new Set(['deployment', 'i18n', 'instrument-tunings', 'pitch-detection', 'pwa', 'reference-tone', 'tuner-ui']),
    )
  })

  it('每個 Scenario 都有對應的驗證方式', () => {
    const missing = scenarios.filter((s) => !SCENARIO_COVERAGE[s.key]).map((s) => s.key)
    expect(missing).toEqual([])
  })

  it('對照表沒有多餘或拼錯的項目', () => {
    const keys = new Set(scenarios.map((s) => s.key))
    const extra = Object.keys(SCENARIO_COVERAGE).filter((key) => !keys.has(key))
    expect(extra).toEqual([])
  })

  it('每個 Scenario 至少有一種驗證方式', () => {
    const empty = Object.entries(SCENARIO_COVERAGE)
      .filter(([, coverage]) => !coverage.tests?.length && !coverage.scripts?.length && !coverage.manual)
      .map(([key]) => key)
    expect(empty).toEqual([])
  })

  it('對照表指到的測試標題都存在', () => {
    const unknown = Object.entries(SCENARIO_COVERAGE).flatMap(([key, coverage]) =>
      (coverage.tests ?? []).filter((title) => !titles.has(title)).map((title) => `${key} -> ${title}`),
    )
    expect(unknown).toEqual([])
  })

  it('只靠人工驗證的 Scenario 必須註明原因', () => {
    const manualOnly = Object.entries(SCENARIO_COVERAGE)
      .filter(([, coverage]) => !coverage.tests?.length && !coverage.scripts?.length)
      .map(([key]) => key)
    // 目前所有 Scenario 都至少有一項自動化或指令驗證；人工驗證只是補強。
    expect(manualOnly).toEqual([])
  })
})

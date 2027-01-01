import { SCENARIO_COVERAGE } from './mapping.ts'
import { readScenarios, readTestTitles } from './scenarios.ts'

const scenarios = readScenarios()
const titles = readTestTitles()

describe('spec Scenario 覆蓋率', () => {
  it('讀得到所有 spec 與進行中 delta 的 Scenario', () => {
    expect(scenarios.length).toBeGreaterThan(60)
    expect(new Set(scenarios.map((s) => s.capability))).toEqual(
      new Set(['deployment', 'i18n', 'instrument-tunings', 'navigation', 'pitch-detection', 'pwa', 'reference-tone', 'tuner-ui']),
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
      .filter(([, c]) => !c.tests?.length && !c.scripts?.length && !c.manual && !c.pending)
      .map(([key]) => key)
    expect(empty).toEqual([])
  })

  it('只有進行中 change 新增或修改的 Scenario 可以標為待實作', () => {
    const fromSpec = new Set(scenarios.filter((s) => s.source === 'spec').map((s) => s.key))
    const invalid = Object.entries(SCENARIO_COVERAGE)
      .filter(([key, c]) => c.pending && fromSpec.has(key))
      .map(([key]) => key)
    expect(invalid).toEqual([])
  })

  it('對照表指到的測試標題都存在', () => {
    const unknown = Object.entries(SCENARIO_COVERAGE).flatMap(([key, coverage]) =>
      (coverage.tests ?? []).filter((title) => !titles.has(title)).map((title) => `${key} -> ${title}`),
    )
    expect(unknown).toEqual([])
  })

  it('只靠人工驗證的 Scenario 必須註明原因', () => {
    const manualOnly = Object.entries(SCENARIO_COVERAGE)
      .filter(([, c]) => !c.tests?.length && !c.scripts?.length && !c.pending)
      .map(([key]) => key)
    // 目前所有 Scenario 都至少有一項自動化或指令驗證；人工驗證只是補強。
    expect(manualOnly).toEqual([])
  })
})

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { activeChanges, applyDelta, parseDelta, parseRequirements, readScenarios } from './scenarios.ts'

const MAIN = `# demo Specification
## Purpose
示範用。
## Requirements
### Requirement: 甲
#### Scenario: 甲一
- **WHEN** a
- **THEN** b
#### Scenario: 甲二
- **WHEN** a
- **THEN** b
### Requirement: 乙
#### Scenario: 乙一
- **WHEN** a
- **THEN** b
### Requirement: 丙
#### Scenario: 丙一
- **WHEN** a
- **THEN** b
`

const DELTA = `## ADDED Requirements
### Requirement: 丁
#### Scenario: 丁一
- **WHEN** a
- **THEN** b

## MODIFIED Requirements
### Requirement: 甲
#### Scenario: 甲一
- **WHEN** a
- **THEN** c
#### Scenario: 甲三
- **WHEN** a
- **THEN** c

## REMOVED Requirements
### Requirement: 乙
**Reason**: 不需要
**Migration**: 無

## RENAMED Requirements
- FROM: \`### Requirement: 丙\`
- TO: \`### Requirement: 丙新\`
`

describe('spec delta 解析', () => {
  it('依出現順序解析 Requirement 與 Scenario', () => {
    expect(parseRequirements(MAIN).map((r) => [r.name, r.scenarios])).toEqual([
      ['甲', ['甲一', '甲二']],
      ['乙', ['乙一']],
      ['丙', ['丙一']],
    ])
  })

  it('依操作分組解析 ADDED、MODIFIED、REMOVED 與 RENAMED', () => {
    const delta = parseDelta(DELTA)
    expect(delta.added.map((r) => r.name)).toEqual(['丁'])
    expect(delta.modified.map((r) => [r.name, r.scenarios])).toEqual([['甲', ['甲一', '甲三']]])
    expect(delta.removed).toEqual(['乙'])
    expect(delta.renamed).toEqual([{ from: '丙', to: '丙新' }])
  })

  it('套用 delta：MODIFIED 取代 Scenario、REMOVED 刪除、RENAMED 改名、ADDED 新增', () => {
    const result = applyDelta(parseRequirements(MAIN), parseDelta(DELTA))
    expect(result.map((r) => [r.name, r.scenarios, r.source])).toEqual([
      ['甲', ['甲一', '甲三'], 'change'],
      ['丙新', ['丙一'], 'change'],
      ['丁', ['丁一'], 'change'],
    ])
  })

  it('MODIFIED 或 ADDED 找不到既有 Requirement 時附加在最後，同名 ADDED 則取代', () => {
    const base = parseRequirements(MAIN)
    const result = applyDelta(base, {
      added: [{ name: '甲', scenarios: ['新甲'], source: 'change' }],
      modified: [{ name: '戊', scenarios: ['戊一'], source: 'change' }],
      removed: [],
      renamed: [],
    })
    expect(result.map((r) => [r.name, r.scenarios])).toEqual([
      ['甲', ['新甲']],
      ['乙', ['乙一']],
      ['丙', ['丙一']],
      ['戊', ['戊一']],
    ])
    expect(base[0]!.scenarios).toEqual(['甲一', '甲二'])
  })
})

describe('readScenarios 合併主規格與進行中 change', () => {
  let root = ''
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'scenarios-'))
    write('specs/demo/spec.md', MAIN)
    write('specs/other/spec.md', '### Requirement: 己\n#### Scenario: 己一\n')
    write('changes/my-change/specs/demo/spec.md', DELTA)
    write('changes/my-change/specs/fresh/spec.md', '## ADDED Requirements\n### Requirement: 庚\n#### Scenario: 庚一\n')
    write('changes/archive/2027-01-01-old/specs/demo/spec.md', '## REMOVED Requirements\n### Requirement: 甲\n')
  })

  afterEach(() => rmSync(root, { recursive: true, force: true }))

  it('套用進行中 change 的 delta，忽略 archive，並標示來源', () => {
    const scenarios = readScenarios(join(root, 'specs'), join(root, 'changes'))
    expect(scenarios.map((s) => `${s.key} (${s.source})`)).toEqual([
      'demo | 甲 | 甲一 (change)',
      'demo | 甲 | 甲三 (change)',
      'demo | 丙新 | 丙一 (change)',
      'demo | 丁 | 丁一 (change)',
      'fresh | 庚 | 庚一 (change)',
      'other | 己 | 己一 (spec)',
    ])
  })

  it('沒有 changes 目錄時只讀主規格', () => {
    const scenarios = readScenarios(join(root, 'specs'), join(root, 'missing'))
    expect(scenarios.every((s) => s.source === 'spec')).toBe(true)
    expect(scenarios).toHaveLength(5)
  })

  it('列出進行中的 change，不含 archive', () => {
    expect(activeChanges(join(root, 'changes'))).toEqual(['my-change'])
    expect(activeChanges(join(root, 'missing'))).toEqual([])
  })
})

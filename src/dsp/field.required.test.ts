import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * 實測回歸測試的防護：確保實測資料與對應的測試一直存在、沒被改動、也沒被跳過。
 * 這個檔案本身失敗，代表必要的回歸測試被削弱了。
 */
const FIXTURE_DIR = 'src/test/fixtures/field'
const MANIFEST_FILE = 'MANIFEST.json'
const FIELD_TESTS = readdirSync('src/dsp')
  .filter((name) => /^field\.(?!required\.).+\.test\.ts$/.test(name))
  .map((name) => `src/dsp/${name}`)

type Entry = { sha256: string; recorded: string; device: string; content: string; tests: string[] }
const manifest = JSON.parse(readFileSync(join(FIXTURE_DIR, MANIFEST_FILE), 'utf8')) as {
  files: Record<string, Entry>
}
const entries = Object.entries(manifest.files)

const sha256 = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex')

/** 每個實測測試檔至少要有這麼多個測試，避免被刪到只剩空殼。 */
const MIN_TESTS: Record<string, number> = {
  'src/dsp/field.pizzicato.test.ts': 8,
  'src/dsp/field.bowed.test.ts': 11,
}

describe('必要的實測回歸測試', () => {
  it('實測資料的 manifest 至少登記一筆', () => {
    expect(entries.length).toBeGreaterThan(0)
  })

  it.each(entries)('%s 存在且內容未被修改', (file, entry) => {
    expect(sha256(join(FIXTURE_DIR, file))).toBe(entry.sha256)
  })

  it('資料夾裡沒有未登記的實測資料', () => {
    const files = readdirSync(FIXTURE_DIR).filter((name) => name !== MANIFEST_FILE)
    expect(files.filter((name) => !manifest.files[name])).toEqual([])
  })

  it.each(entries)('%s 至少被一個實測測試引用', (file, entry) => {
    expect(entry.tests.length).toBeGreaterThan(0)
    for (const test of entry.tests) {
      expect(readFileSync(test, 'utf8'), test).toContain(file)
    }
  })

  it('manifest 列出的測試檔都存在於實測測試清單', () => {
    const listed = new Set(entries.flatMap(([, entry]) => entry.tests))
    expect([...listed].filter((test) => !FIELD_TESTS.includes(test))).toEqual([])
  })

  it.each(FIELD_TESTS)('%s 沒有被 skip、only 或 todo', (test) => {
    const source = readFileSync(test, 'utf8')
    expect(source).not.toMatch(/\b(?:describe|it|test)\s*\.\s*(?:skip|only|todo|skipIf|runIf)\b/)
    expect(source).not.toMatch(/\b(?:xit|xdescribe|xtest)\s*\(/)
  })

  it.each(Object.entries(MIN_TESTS))('%s 至少有 %i 個測試', (test, min) => {
    const source = readFileSync(test, 'utf8')
    const count = (source.match(/^\s*it(?:\.each\([\s\S]*?\))?\(/gm) ?? []).length
    expect(count).toBeGreaterThanOrEqual(min)
  })
})

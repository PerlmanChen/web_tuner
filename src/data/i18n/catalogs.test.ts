import { INSTRUMENTS } from '../instruments'
import { CATALOGS, en, type MessageKey, zhHant } from './catalogs'

const keys = (catalog: object) => Object.keys(catalog).sort()

describe('語系檔', () => {
  it('英文與繁體中文的 key 一致', () => {
    expect(keys(zhHant)).toEqual(keys(en))
  })

  it('沒有空字串', () => {
    for (const catalog of Object.values(CATALOGS)) {
      expect(Object.values(catalog).filter((v) => v.trim() === '')).toEqual([])
    }
  })

  it('兩種語言的 placeholder 一致', () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const key of keys(en) as MessageKey[]) {
      expect(placeholders(zhHant[key] ?? ''), key).toEqual(placeholders(en[key]))
    }
  })

  it('翻譯所有內建樂器與調弦名稱', () => {
    const needed = INSTRUMENTS.flatMap((i) => [i.nameKey, ...i.tunings.map((t) => t.nameKey!)])
    for (const key of needed) {
      expect(en, key).toHaveProperty([key])
      expect(zhHant, key).toHaveProperty([key])
    }
  })
})

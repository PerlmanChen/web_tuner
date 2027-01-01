import { INSTRUMENTS } from '../instruments'
import { CATALOGS, en, type MessageKey, zhHant } from './catalogs'

const keys = (catalog: object) => Object.keys(catalog).sort()

describe('catalogs', () => {
  it('have the same keys in English and Traditional Chinese', () => {
    expect(keys(zhHant)).toEqual(keys(en))
  })

  it('have no empty strings', () => {
    for (const catalog of Object.values(CATALOGS)) {
      expect(Object.values(catalog).filter((v) => v.trim() === '')).toEqual([])
    }
  })

  it('use the same placeholders in both languages', () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const key of keys(en) as MessageKey[]) {
      expect(placeholders(zhHant[key] ?? ''), key).toEqual(placeholders(en[key]))
    }
  })

  it('translate every built-in instrument and tuning name', () => {
    const needed = INSTRUMENTS.flatMap((i) => [i.nameKey, ...i.tunings.map((t) => t.nameKey!)])
    for (const key of needed) {
      expect(en, key).toHaveProperty([key])
      expect(zhHant, key).toHaveProperty([key])
    }
  })
})

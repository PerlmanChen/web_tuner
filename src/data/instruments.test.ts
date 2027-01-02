import {
  findInstrument,
  INSTRUMENTS,
  standardTuning,
  stringFrequencies,
  stringLabels,
} from './instruments'

const labels = (instrumentId: string) => stringLabels(standardTuning(findInstrument(instrumentId)!))

describe('內建樂器', () => {
  it('列出 Violin、Viola、Cello、Guitar 與 Ukulele', () => {
    expect(INSTRUMENTS.map((i) => i.id)).toEqual(['violin', 'viola', 'cello', 'guitar', 'ukulele'])
  })

  it('以演奏順序定義標準調弦', () => {
    expect(labels('violin')).toEqual(['G3', 'D4', 'A4', 'E5'])
    expect(labels('viola')).toEqual(['C3', 'G3', 'D4', 'A4'])
    expect(labels('cello')).toEqual(['C2', 'G2', 'D3', 'A3'])
    expect(labels('guitar')).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
  })

  it('吉他只有標準調弦', () => {
    expect(findInstrument('guitar')!.tuning.id).toBe('guitar.standard')
    expect(labels('guitar')).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
  })

  it('維持烏克麗麗 re-entrant 順序 G4 C4 E4 A4', () => {
    expect(labels('ukulele')).toEqual(['G4', 'C4', 'E4', 'A4'])
    const [g4, c4] = findInstrument('ukulele')!.tuning.strings
    expect(g4).toBeGreaterThan(c4!)
  })

  it('每種樂器只有一個調弦，id 由樂器推導且唯一', () => {
    const ids = INSTRUMENTS.map((i) => i.tuning.id)
    expect(ids).toEqual(INSTRUMENTS.map((i) => `${i.id}.standard`))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('由參考音高推導頻率', () => {
    const cello = standardTuning(findInstrument('cello')!)
    expect(stringFrequencies(cello, 440)[0]).toBeCloseTo(65.406, 2)
    const violin = standardTuning(findInstrument('violin')!)
    expect(stringFrequencies(violin, 440)[2]).toBeCloseTo(440, 8)
    expect(stringFrequencies(violin, 415)[2]).toBeCloseTo(415, 8)
  })

  it('未知樂器回傳 undefined', () => {
    expect(findInstrument('bass')).toBeUndefined()
  })
})

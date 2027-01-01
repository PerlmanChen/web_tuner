import {
  findInstrument,
  INSTRUMENTS,
  standardTuning,
  stringFrequencies,
  stringLabels,
} from './instruments'

const labels = (instrumentId: string, tuningIndex = 0) =>
  stringLabels(findInstrument(instrumentId)!.tunings[tuningIndex]!)

describe('built-in instruments', () => {
  it('lists Violin, Viola, Cello, Guitar and Ukulele', () => {
    expect(INSTRUMENTS.map((i) => i.id)).toEqual(['violin', 'viola', 'cello', 'guitar', 'ukulele'])
  })

  it('defines the standard tunings in playing order', () => {
    expect(labels('violin')).toEqual(['G3', 'D4', 'A4', 'E5'])
    expect(labels('viola')).toEqual(['C3', 'G3', 'D4', 'A4'])
    expect(labels('cello')).toEqual(['C2', 'G2', 'D3', 'A3'])
    expect(labels('guitar')).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
  })

  it('offers five guitar tunings', () => {
    const guitar = findInstrument('guitar')!
    expect(guitar.tunings.map((t) => t.nameKey)).toEqual([
      'tuning.standard',
      'tuning.dropD',
      'tuning.dadgad',
      'tuning.openG',
      'tuning.halfStepDown',
    ])
    expect(labels('guitar', 1)).toEqual(['D2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    expect(labels('guitar', 2)).toEqual(['D2', 'A2', 'D3', 'G3', 'A3', 'D4'])
    expect(labels('guitar', 3)).toEqual(['D2', 'G2', 'D3', 'G3', 'B3', 'D4'])
    expect(labels('guitar', 4)).toEqual(['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'])
  })

  it('keeps the re-entrant ukulele order G4 C4 E4 A4', () => {
    expect(labels('ukulele')).toEqual(['G4', 'C4', 'E4', 'A4'])
    expect(labels('ukulele', 1)).toEqual(['D3', 'G3', 'B3', 'E4'])
    const [g4, c4] = findInstrument('ukulele')!.tunings[0]!.strings
    expect(g4).toBeGreaterThan(c4!)
  })

  it('marks every preset as built-in with a unique id', () => {
    const tunings = INSTRUMENTS.flatMap((i) => i.tunings)
    expect(tunings.every((t) => t.builtIn)).toBe(true)
    expect(new Set(tunings.map((t) => t.id)).size).toBe(tunings.length)
  })

  it('derives frequencies from the reference pitch', () => {
    const cello = standardTuning(findInstrument('cello')!)
    expect(stringFrequencies(cello, 440)[0]).toBeCloseTo(65.406, 2)
    const violin = standardTuning(findInstrument('violin')!)
    expect(stringFrequencies(violin, 440)[2]).toBeCloseTo(440, 8)
    expect(stringFrequencies(violin, 415)[2]).toBeCloseTo(415, 8)
  })

  it('returns undefined for an unknown instrument', () => {
    expect(findInstrument('bass')).toBeUndefined()
  })
})

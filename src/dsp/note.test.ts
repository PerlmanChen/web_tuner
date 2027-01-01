import { centsBetween, hzToNote, midiToName, nameToMidi, noteToHz } from './note'

describe('noteToHz', () => {
  it('maps A4 to the reference pitch', () => {
    expect(noteToHz(69)).toBeCloseTo(440, 10)
    expect(noteToHz(69, 415)).toBeCloseTo(415, 10)
  })

  it('computes known equal-tempered frequencies', () => {
    expect(noteToHz(40)).toBeCloseTo(82.4069, 3) // E2
    expect(noteToHz(36)).toBeCloseTo(65.4064, 3) // C2
  })
})

describe('hzToNote', () => {
  it('reports A4 with 0 cents at 440 Hz', () => {
    const note = hzToNote(440)
    expect(note.name).toBe('A4')
    expect(note.cents).toBeCloseTo(0, 6)
  })

  it('reports +5 cents when 5 cents above A4', () => {
    const note = hzToNote(440 * 2 ** (5 / 1200))
    expect(note.name).toBe('A4')
    expect(note.cents).toBeCloseTo(5, 6)
  })

  it('reports negative cents when below the note', () => {
    const note = hzToNote(440 * 2 ** (-20 / 1200))
    expect(note.name).toBe('A4')
    expect(note.cents).toBeCloseTo(-20, 6)
  })

  it('honours a custom reference pitch', () => {
    const note = hzToNote(415, 415)
    expect(note.name).toBe('A4')
    expect(note.cents).toBeCloseTo(0, 6)
    expect(hzToNote(432, 432).name).toBe('A4')
  })

  it('rounds to the nearest note across the 50 cent boundary', () => {
    expect(hzToNote(440 * 2 ** (49 / 1200)).name).toBe('A4')
    expect(hzToNote(440 * 2 ** (51 / 1200)).name).toBe('A#4')
  })

  it('maps 330 Hz to E4', () => {
    expect(hzToNote(330).name).toBe('E4')
  })
})

describe('centsBetween', () => {
  it('is 1200 per octave and signed', () => {
    expect(centsBetween(880, 440)).toBeCloseTo(1200, 8)
    expect(centsBetween(220, 440)).toBeCloseTo(-1200, 8)
  })
})

describe('midiToName / nameToMidi', () => {
  it('names notes with sharps or flats', () => {
    expect(midiToName(61)).toBe('C#4')
    expect(midiToName(61, true)).toBe('Db4')
    expect(midiToName(36)).toBe('C2')
  })

  it('parses names and round-trips', () => {
    expect(nameToMidi('A4')).toBe(69)
    expect(nameToMidi('C#3')).toBe(49)
    expect(nameToMidi('Eb2')).toBe(39)
    expect(nameToMidi('b3')).toBe(59)
    for (let midi = 24; midi <= 96; midi++) {
      expect(nameToMidi(midiToName(midi))).toBe(midi)
    }
  })

  it('rejects invalid names', () => {
    expect(nameToMidi('H4')).toBeNull()
    expect(nameToMidi('A')).toBeNull()
    expect(nameToMidi('')).toBeNull()
  })
})

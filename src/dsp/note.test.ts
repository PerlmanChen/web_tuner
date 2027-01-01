import { centsBetween, hzToNote, midiToName, nameToMidi, noteToHz } from './note'

describe('noteToHz', () => {
  it('A4 對應到參考音高', () => {
    expect(noteToHz(69)).toBeCloseTo(440, 10)
    expect(noteToHz(69, 415)).toBeCloseTo(415, 10)
  })

  it('計算已知的十二平均律頻率', () => {
    expect(noteToHz(40)).toBeCloseTo(82.4069, 3) // E2
    expect(noteToHz(36)).toBeCloseTo(65.4064, 3) // C2
  })
})

describe('hzToNote', () => {
  it('440 Hz 回報 A4 偏差 0 cents', () => {
    const note = hzToNote(440)
    expect(note.name).toBe('A4')
    expect(note.cents).toBeCloseTo(0, 6)
  })

  it('高於 A4 5 cents 時回報 +5 cents', () => {
    const note = hzToNote(440 * 2 ** (5 / 1200))
    expect(note.name).toBe('A4')
    expect(note.cents).toBeCloseTo(5, 6)
  })

  it('低於該音時回報負的 cents', () => {
    const note = hzToNote(440 * 2 ** (-20 / 1200))
    expect(note.name).toBe('A4')
    expect(note.cents).toBeCloseTo(-20, 6)
  })

  it('套用自訂參考音高', () => {
    const note = hzToNote(415, 415)
    expect(note.name).toBe('A4')
    expect(note.cents).toBeCloseTo(0, 6)
    expect(hzToNote(432, 432).name).toBe('A4')
  })

  it('以 50 cents 為界取最近的音', () => {
    expect(hzToNote(440 * 2 ** (49 / 1200)).name).toBe('A4')
    expect(hzToNote(440 * 2 ** (51 / 1200)).name).toBe('A#4')
  })

  it('330 Hz 對應到 E4', () => {
    expect(hzToNote(330).name).toBe('E4')
  })
})

describe('centsBetween', () => {
  it('每八度 1200 cents 且帶正負號', () => {
    expect(centsBetween(880, 440)).toBeCloseTo(1200, 8)
    expect(centsBetween(220, 440)).toBeCloseTo(-1200, 8)
  })
})

describe('midiToName / nameToMidi', () => {
  it('以升記號或降記號命名音名', () => {
    expect(midiToName(61)).toBe('C#4')
    expect(midiToName(61, true)).toBe('Db4')
    expect(midiToName(36)).toBe('C2')
  })

  it('解析音名並可來回轉換', () => {
    expect(nameToMidi('A4')).toBe(69)
    expect(nameToMidi('C#3')).toBe(49)
    expect(nameToMidi('Eb2')).toBe(39)
    expect(nameToMidi('b3')).toBe(59)
    for (let midi = 24; midi <= 96; midi++) {
      expect(nameToMidi(midiToName(midi))).toBe(midi)
    }
  })

  it('拒絕無效的音名', () => {
    expect(nameToMidi('H4')).toBeNull()
    expect(nameToMidi('A')).toBeNull()
    expect(nameToMidi('')).toBeNull()
  })
})

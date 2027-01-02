import { findInstrument, standardTuning, type Tuning } from '../data/instruments'
import { detect } from '../dsp/detector'
import { centsBetween, noteToHz } from '../dsp/note'
import { detectionSettings } from './detectionRange'

const SR = 48000
const custom = (strings: number[]): Tuning => ({ id: 'c', strings })

function sine(freq: number, size: number): Float32Array {
  return Float32Array.from({ length: size }, (_, i) => 0.5 * Math.sin((2 * Math.PI * freq * i) / SR))
}

describe('detectionSettings', () => {
  it('大提琴 C 弦：下限為 C2 再低 3 個半音', () => {
    const cello = standardTuning(findInstrument('cello')!)
    const { range, frameSize } = detectionSettings(cello, 440, SR)
    expect(range.minHz).toBeCloseTo(55.0, 1) // C2 下方 3 個半音
    const result = detect(sine(noteToHz(36), frameSize), SR, range) // C2 = 65.41 Hz
    expect(result).not.toBeNull()
    expect(Math.abs(centsBetween(result!.hz, noteToHz(36)))).toBeLessThan(1)
  })

  it('切換樂器後套用新範圍', () => {
    const violin = detectionSettings(standardTuning(findInstrument('violin')!), 440, SR)
    const cello = detectionSettings(standardTuning(findInstrument('cello')!), 440, SR)
    expect(violin.range.minHz).toBeCloseTo(164.8, 1) // G3 下方 3 個半音
    expect(cello.range.minHz).toBeCloseTo(55.0, 1)
    expect(cello.frameSize).toBeGreaterThanOrEqual(violin.frameSize)
  })

  it('下限為最低弦再低 3 個半音', () => {
    const guitar = standardTuning(findInstrument('guitar')!)
    const { range, frameSize } = detectionSettings(guitar, 440, SR)
    expect(centsBetween(noteToHz(40), range.minHz)).toBeCloseTo(300, 6) // E2
    expect(range.maxHz).toBe(2500)
    expect(frameSize).toBe(2048)
  })

  it('隨參考音高變動', () => {
    const cello = standardTuning(findInstrument('cello')!)
    const at440 = detectionSettings(cello, 440, SR).range.minHz
    const at415 = detectionSettings(cello, 415, SR).range.minHz
    expect(at415).toBeLessThan(at440)
  })

  it('更低的調弦會放寬範圍並加大 frame', () => {
    const low = custom([28, 45, 50, 55, 59, 64]) // E1 = 41.2 Hz
    const { range, frameSize } = detectionSettings(low, 440, SR)
    expect(range.minHz).toBeLessThan(noteToHz(28))
    expect(frameSize).toBeGreaterThan(2048)

    const result = detect(sine(noteToHz(28), frameSize), SR, range)
    expect(result).not.toBeNull()
    expect(Math.abs(centsBetween(result!.hz, noteToHz(28)))).toBeLessThan(1)
  })

  it('自訂極高音弦時提高上限', () => {
    const high = custom([96, 100, 103, 108]) // up to C8
    expect(detectionSettings(high, 440, SR).range.maxHz).toBeGreaterThan(noteToHz(108))
  })

})

import { findInstrument, standardTuning, type Tuning } from '../data/instruments'
import { detect } from '../dsp/detector'
import { centsBetween, noteToHz } from '../dsp/note'
import { CHROMATIC_RANGE, detectionSettings } from './detectionRange'

const SR = 48000
const custom = (strings: number[]): Tuning => ({ id: 'c', nameKey: 'tuning.standard', strings })

function sine(freq: number, size: number): Float32Array {
  return Float32Array.from({ length: size }, (_, i) => 0.5 * Math.sin((2 * Math.PI * freq * i) / SR))
}

describe('detectionSettings', () => {
  it('沒有調弦時使用 Chromatic 範圍', () => {
    expect(detectionSettings(null, 440, SR)).toEqual({ range: CHROMATIC_RANGE, frameSize: 4096 })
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

  it('低於 C2 的自訂調弦會放寬範圍並加大 frame', () => {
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

  it('空調弦視同 Chromatic', () => {
    expect(detectionSettings(custom([]), 440, SR).range).toEqual(CHROMATIC_RANGE)
  })
})

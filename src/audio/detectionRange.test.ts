import { findInstrument, standardTuning, type Tuning } from '../data/instruments'
import { detect } from '../dsp/detector'
import { centsBetween, noteToHz } from '../dsp/note'
import { CHROMATIC_RANGE, detectionSettings } from './detectionRange'

const SR = 48000
const custom = (strings: number[]): Tuning => ({ id: 'c', name: 'c', strings, builtIn: false })

function sine(freq: number, size: number): Float32Array {
  return Float32Array.from({ length: size }, (_, i) => 0.5 * Math.sin((2 * Math.PI * freq * i) / SR))
}

describe('detectionSettings', () => {
  it('uses the chromatic range without a tuning', () => {
    expect(detectionSettings(null, 440, SR)).toEqual({ range: CHROMATIC_RANGE, frameSize: 4096 })
  })

  it('sets the lower bound three semitones below the lowest string', () => {
    const guitar = standardTuning(findInstrument('guitar')!)
    const { range, frameSize } = detectionSettings(guitar, 440, SR)
    expect(centsBetween(noteToHz(40), range.minHz)).toBeCloseTo(300, 6) // E2
    expect(range.maxHz).toBe(2500)
    expect(frameSize).toBe(2048)
  })

  it('follows the reference pitch', () => {
    const cello = standardTuning(findInstrument('cello')!)
    const at440 = detectionSettings(cello, 440, SR).range.minHz
    const at415 = detectionSettings(cello, 415, SR).range.minHz
    expect(at415).toBeLessThan(at440)
  })

  it('widens the range and frame for a custom tuning below C2', () => {
    const low = custom([28, 45, 50, 55, 59, 64]) // E1 = 41.2 Hz
    const { range, frameSize } = detectionSettings(low, 440, SR)
    expect(range.minHz).toBeLessThan(noteToHz(28))
    expect(frameSize).toBeGreaterThan(2048)

    const result = detect(sine(noteToHz(28), frameSize), SR, range)
    expect(result).not.toBeNull()
    expect(Math.abs(centsBetween(result!.hz, noteToHz(28)))).toBeLessThan(1)
  })

  it('raises the upper bound for very high custom strings', () => {
    const high = custom([96, 100, 103, 108]) // up to C8
    expect(detectionSettings(high, 440, SR).range.maxHz).toBeGreaterThan(noteToHz(108))
  })

  it('treats an empty tuning like chromatic', () => {
    expect(detectionSettings(custom([]), 440, SR).range).toEqual(CHROMATIC_RANGE)
  })
})

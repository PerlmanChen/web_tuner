import { findInstrument, standardTuning } from '../data/instruments'
import { noteToHz } from './note'
import { createPipeline, DROPOUT_HOLD_MS, type Pipeline } from './pipeline'

const SR = 48000
const FRAME_MS = 1000 / 60
const guitar = standardTuning(findInstrument('guitar')!)

function sine(freq: number, size = 2048): Float32Array {
  return Float32Array.from({ length: size }, (_, i) => 0.4 * Math.sin((2 * Math.PI * freq * i) / SR))
}

function run(p: Pipeline, freq: number, frames: number, startMs = 0) {
  let reading = null
  for (let i = 0; i < frames; i++) reading = p.process(sine(freq), SR, startMs + i * FRAME_MS)
  return reading
}

describe('createPipeline', () => {
  it('reports the nearest note and its offset in chromatic mode', () => {
    const p = createPipeline({ refA4: 440, tuning: null, manualString: null })
    const reading = run(p, 330, 5)!
    expect(reading.noteName).toBe('E4')
    expect(reading.cents).toBeCloseTo(1200 * Math.log2(330 / noteToHz(64)), 0)
    expect(reading.targetIndex).toBeNull()
    expect(reading.targetName).toBeNull()
  })

  it('highlights the nearest string and measures against it in instrument mode', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: null })
    const reading = run(p, noteToHz(50) * 2 ** (10 / 1200), 5)! // D3 + 10 cents
    expect(reading.targetName).toBe('D3')
    expect(reading.targetIndex).toBe(2)
    expect(reading.cents).toBeCloseTo(10, 0)
  })

  it('measures against a manually selected string regardless of the nearest one', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: 0 })
    const reading = run(p, noteToHz(45), 5)! // A2 played, E2 selected
    expect(reading.targetName).toBe('E2')
    expect(reading.noteName).toBe('A2')
    expect(reading.cents).toBeCloseTo(500, 0)

    p.configure({ manualString: null })
    expect(run(p, noteToHz(45), 5, 200)!.targetName).toBe('A2')
  })

  it('ignores an out-of-range manual string', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: 9 })
    expect(run(p, noteToHz(45), 3)!.targetName).toBe('A2')
  })

  it('reports in tune only after 500 ms within ±5 cents', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: null })
    expect(run(p, noteToHz(45), 20)!.inTune).toBe(false) // about 317 ms
    expect(run(p, noteToHz(45), 15, 20 * FRAME_MS)!.inTune).toBe(true)
  })

  it('applies the reference pitch', () => {
    const p = createPipeline({ refA4: 440, tuning: null, manualString: null })
    p.configure({ refA4: 432 })
    const reading = run(p, 432, 5)!
    expect(reading.noteName).toBe('A4')
    expect(Math.abs(reading.cents)).toBeLessThan(0.5)
  })

  it('holds the last reading through a short dropout, then goes idle', () => {
    const p = createPipeline({ refA4: 440, tuning: null, manualString: null })
    const reading = run(p, 440, 3)!
    const silence = new Float32Array(2048)
    const t = 2 * FRAME_MS
    expect(p.process(silence, SR, t + DROPOUT_HOLD_MS)).toBe(reading)
    expect(p.process(silence, SR, t + DROPOUT_HOLD_MS + 1)).toBeNull()
    expect(p.process(silence, SR, t + 1000)).toBeNull()
  })

  it('returns null for silence from the start', () => {
    const p = createPipeline({ refA4: 440, tuning: null, manualString: null })
    expect(p.process(new Float32Array(2048), SR, 0)).toBeNull()
  })

  it('exposes detection settings that follow the tuning', () => {
    const p = createPipeline({ refA4: 440, tuning: null, manualString: null })
    expect(p.detection(SR).range.minHz).toBe(55)
    p.configure({ tuning: guitar })
    expect(p.detection(SR).range.minHz).toBeLessThan(noteToHz(40))
  })

  it('resets in-tune state when the target changes', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: null })
    expect(run(p, noteToHz(45), 40)!.inTune).toBe(true)
    p.configure({ manualString: 1 })
    expect(run(p, noteToHz(45), 1, 40 * FRAME_MS)!.inTune).toBe(false)
    p.reset()
    expect(p.process(new Float32Array(2048), SR, 41 * FRAME_MS)).toBeNull()
  })
})

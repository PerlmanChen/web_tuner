import { findInstrument, standardTuning, stringFrequencies } from '../data/instruments'
import { centsBetween, noteToHz } from './note'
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
  it('半音階', () => {
    const violin = standardTuning(findInstrument('violin')!)
    const p = createPipeline({ refA4: 440, tuning: violin, manualString: null })
    const reading = run(p, 330, 5)!
    // 偵測到的音仍是最近的 E4，但偏差以最近的弦 D4 為基準，而不是 E4
    expect(reading.noteName).toBe('E4')
    expect(reading.targetName).toBe('D4')
    expect(reading.cents).toBeCloseTo(centsBetween(330, noteToHz(62)), 0)
  })

  it('Instrument 模式標示最近的弦並以它為基準', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: null })
    const reading = run(p, noteToHz(50) * 2 ** (10 / 1200), 5)! // D3 + 10 cents
    expect(reading.targetName).toBe('D3')
    expect(reading.targetIndex).toBe(2)
    expect(reading.cents).toBeCloseTo(10, 0)
  })

  it('參考音高 432 Hz 時 Violin A 弦的目標頻率為 432 Hz', () => {
    const violin = standardTuning(findInstrument('violin')!)
    const p = createPipeline({ refA4: 432, tuning: violin, manualString: null })
    const reading = run(p, 432, 5)!
    expect(reading.noteName).toBe('A4')
    expect(reading.targetName).toBe('A4')
    expect(reading.targetIndex).toBe(2)
    expect(Math.abs(reading.cents)).toBeLessThan(1)
    expect(stringFrequencies(violin, 432)[2]).toBeCloseTo(432, 6)
  })

  it('手動選弦時不論哪條最近都以該弦為基準', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: 0 })
    const reading = run(p, noteToHz(45), 5)! // A2 played, E2 selected
    expect(reading.targetName).toBe('E2')
    expect(reading.noteName).toBe('A2')
    expect(reading.cents).toBeCloseTo(500, 0)

    p.configure({ manualString: null })
    expect(run(p, noteToHz(45), 5, 200)!.targetName).toBe('A2')
  })

  it('忽略超出範圍的手動選弦', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: 9 })
    expect(run(p, noteToHz(45), 3)!.targetName).toBe('A2')
  })

  it('±5 cents 內滿 500 ms 才回報準確', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: null })
    expect(run(p, noteToHz(45), 20)!.inTune).toBe(false) // about 317 ms
    expect(run(p, noteToHz(45), 15, 20 * FRAME_MS)!.inTune).toBe(true)
  })

  it('套用參考音高', () => {
    const violin = standardTuning(findInstrument('violin')!)
    const p = createPipeline({ refA4: 440, tuning: violin, manualString: 2 }) // A 弦
    p.configure({ refA4: 432 })
    const reading = run(p, 432, 5)!
    expect(reading.noteName).toBe('A4')
    expect(Math.abs(reading.cents)).toBeLessThan(0.5)
  })

  it('短暫斷訊保留上次讀數，之後轉為閒置', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: null })
    const reading = run(p, 440, 3)!
    const silence = new Float32Array(2048)
    const t = 2 * FRAME_MS
    expect(p.process(silence, SR, t + DROPOUT_HOLD_MS)).toBe(reading)
    expect(p.process(silence, SR, t + DROPOUT_HOLD_MS + 1)).toBeNull()
    expect(p.process(silence, SR, t + 1000)).toBeNull()
  })

  it('一開始就靜音時回傳 null', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: null })
    expect(p.process(new Float32Array(2048), SR, 0)).toBeNull()
  })

  it('偵測設定隨調弦變動', () => {
    const p = createPipeline({ refA4: 440, tuning: standardTuning(findInstrument('violin')!), manualString: null })
    expect(p.detection(SR).range.minHz).toBeCloseTo(164.8, 1)
    p.configure({ tuning: guitar })
    expect(p.detection(SR).range.minHz).toBeLessThan(noteToHz(40))
  })

  it('目標改變時重置準確狀態', () => {
    const p = createPipeline({ refA4: 440, tuning: guitar, manualString: null })
    expect(run(p, noteToHz(45), 40)!.inTune).toBe(true)
    p.configure({ manualString: 1 })
    expect(run(p, noteToHz(45), 1, 40 * FRAME_MS)!.inTune).toBe(false)
    p.reset()
    expect(p.process(new Float32Array(2048), SR, 41 * FRAME_MS)).toBeNull()
  })
})

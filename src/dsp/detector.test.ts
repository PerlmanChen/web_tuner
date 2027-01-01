import { CLARITY_THRESHOLD, detect, requiredFrameSize } from './detector'
import { centsBetween } from './note'

const SR = 44100
const RANGE = { minHz: 50, maxHz: 2500 }

function synth(freq: number, harmonics: number[], size = 2048, phase = 0.3): Float32Array {
  const out = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    let v = 0
    harmonics.forEach((amp, k) => {
      v += amp * Math.sin(2 * Math.PI * freq * (k + 1) * (i / SR) + phase * (k + 1))
    })
    out[i] = v
  }
  return out
}

function scale(frame: Float32Array, gain: number): Float32Array {
  return frame.map((v) => v * gain)
}

function whiteNoise(size: number, amp: number): Float32Array {
  let seed = 12345
  const out = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    out[i] = (seed / 0xffffffff - 0.5) * 2 * amp
  }
  return out
}

describe('detect', () => {
  it.each([65.41, 82.41, 110, 196, 330, 440, 880, 1318.5, 2000])(
    '偵測 %f Hz sine 誤差在 1 cent 內',
    (freq) => {
      const result = detect(scale(synth(freq, [1], 4096), 0.5), SR, RANGE)
      expect(result).not.toBeNull()
      expect(Math.abs(centsBetween(result!.hz, freq))).toBeLessThan(1)
    },
  )

  it('在預設 2048 樣本 frame 中偵測 C2（65.41 Hz）', () => {
    const result = detect(scale(synth(65.41, [1]), 0.5), SR, { minHz: 55, maxHz: 2500 })
    expect(result).not.toBeNull()
    expect(Math.abs(centsBetween(result!.hz, 65.41))).toBeLessThan(1)
  })

  it('偵測類 sawtooth 音色誤差在 1 cent 內', () => {
    const saw = Array.from({ length: 12 }, (_, k) => 1 / (k + 1))
    const result = detect(scale(synth(196, saw), 0.3), SR, RANGE)
    expect(Math.abs(centsBetween(result!.hz, 196))).toBeLessThan(1)
  })

  it('基頻弱於第二泛音時不回報八度錯誤', () => {
    const weak = [0.3, 1, 0.8, 0.6, 0.45, 0.3, 0.2]
    const result = detect(scale(synth(196, weak), 0.3), SR, RANGE)
    expect(result).not.toBeNull()
    expect(Math.abs(centsBetween(result!.hz, 196))).toBeLessThan(5)
    expect(result!.hz).toBeLessThan(300)
  })

  it('靜音與極小音量回傳 null', () => {
    expect(detect(new Float32Array(2048), SR, RANGE)).toBeNull()
    expect(detect(scale(synth(440, [1]), 0.001), SR, RANGE)).toBeNull()
  })

  it('寬頻雜訊回傳 null', () => {
    expect(detect(whiteNoise(2048, 0.5), SR, RANGE)).toBeNull()
  })

  it('忽略超出允許範圍的音高', () => {
    expect(detect(scale(synth(440, [1]), 0.5), SR, { minHz: 250, maxHz: 300 })).toBeNull()
    expect(detect(scale(synth(100, [1]), 0.5), SR, { minHz: 200, maxHz: 2500 })).toBeNull()
  })

  it('乾淨音色的 clarity 高於門檻', () => {
    const result = detect(scale(synth(440, [1]), 0.5), SR, RANGE)
    expect(result!.clarity).toBeGreaterThanOrEqual(CLARITY_THRESHOLD)
  })

  it('frame 長度不足以涵蓋該範圍時回傳 null', () => {
    expect(detect(new Float32Array(16).fill(0.5), SR, RANGE)).toBeNull()
  })
})

describe('requiredFrameSize', () => {
  it('到 C2 附近用 2048 樣本，更低的調弦則加大', () => {
    expect(requiredFrameSize(55, SR)).toBe(2048)
    expect(requiredFrameSize(30, SR)).toBe(4096)
    expect(requiredFrameSize(16, SR)).toBe(8192)
  })
})

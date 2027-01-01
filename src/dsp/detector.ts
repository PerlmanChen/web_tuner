/** Below this RMS level the input is treated as silence. */
export const SILENCE_RMS = 0.01
/** MPM peak value below this means the signal is not clearly pitched. */
export const CLARITY_THRESHOLD = 0.9
/** MPM key-maximum factor: pick the first peak above K * highest peak. */
const PEAK_K = 0.93
const MIN_FRAME_SIZE = 2048

export type FrequencyRange = { minHz: number; maxHz: number }
export type Detection = { hz: number; clarity: number }

/** Smallest power-of-two frame (>= 2048) that holds about 2.5 periods of `minHz`. */
export function requiredFrameSize(minHz: number, sampleRate: number): number {
  const needed = (2.5 * sampleRate) / minHz
  let size = MIN_FRAME_SIZE
  while (size < needed) size *= 2
  return size
}

function rms(frame: Float32Array): number {
  let sum = 0
  for (let i = 0; i < frame.length; i++) sum += frame[i]! * frame[i]!
  return Math.sqrt(sum / frame.length)
}

/** Normalised square difference function (McLeod & Wyvill, 2005). */
function nsdf(frame: Float32Array, maxLag: number): Float64Array {
  const n = frame.length
  const out = new Float64Array(maxLag + 1)
  for (let tau = 0; tau <= maxLag; tau++) {
    let acf = 0
    let m = 0
    for (let j = 0; j < n - tau; j++) {
      const a = frame[j]!
      const b = frame[j + tau]!
      acf += a * b
      m += a * a + b * b
    }
    out[tau] = m > 0 ? (2 * acf) / m : 0
  }
  return out
}

type Peak = { lag: number; value: number }

function pickPeaks(values: Float64Array, minLag: number, maxLag: number): Peak[] {
  const peaks: Peak[] = []
  let i = 0
  // Skip the initial lobe around lag 0, then the following negative region.
  while (i < values.length && values[i]! > 0) i++
  while (i < values.length && values[i]! <= 0) i++

  while (i < values.length) {
    let best: Peak | null = null
    while (i < values.length && values[i]! > 0) {
      if (!best || values[i]! > best.value) best = { lag: i, value: values[i]! }
      i++
    }
    if (best && best.lag >= minLag && best.lag <= maxLag) peaks.push(best)
    while (i < values.length && values[i]! <= 0) i++
  }
  return peaks
}

function interpolate(values: Float64Array, lag: number): Peak {
  const left = values[lag - 1]
  const mid = values[lag]!
  const right = values[lag + 1]
  if (left === undefined || right === undefined) return { lag, value: mid }
  const denom = left - 2 * mid + right
  if (denom === 0) return { lag, value: mid }
  const shift = (0.5 * (left - right)) / denom
  return { lag: lag + shift, value: mid - 0.25 * (left - right) * shift }
}

/**
 * Detects the fundamental frequency of a monophonic frame with the McLeod Pitch Method.
 * Returns null for silence, unpitched noise, or when no peak falls inside `range`.
 */
export function detect(frame: Float32Array, sampleRate: number, range: FrequencyRange): Detection | null {
  if (rms(frame) < SILENCE_RMS) return null

  const minLag = Math.max(2, Math.floor(sampleRate / range.maxHz))
  const maxLag = Math.min(frame.length - 2, Math.ceil(sampleRate / range.minHz))
  if (maxLag <= minLag) return null

  const values = nsdf(frame, maxLag + 1)
  const peaks = pickPeaks(values, minLag, maxLag)
  if (peaks.length === 0) return null

  const highest = Math.max(...peaks.map((p) => p.value))
  const chosen = peaks.find((p) => p.value >= PEAK_K * highest)
  if (!chosen) return null

  const refined = interpolate(values, chosen.lag)
  if (refined.value < CLARITY_THRESHOLD) return null
  return { hz: sampleRate / refined.lag, clarity: Math.min(refined.value, 1) }
}

import { type FrequencyRange, requiredFrameSize } from '../dsp/detector'
import { noteToHz } from '../dsp/note'
import type { Tuning } from '../data/instruments'

/** Semitones of headroom below the lowest and above the highest string. */
export const RANGE_MARGIN_SEMITONES = 3
/** Upper limit used unless a tuning needs more. */
export const DEFAULT_MAX_HZ = 2500

export type DetectionSettings = { range: FrequencyRange; frameSize: number }

/**
 * Detection range for the selected tuning: the lower bound follows the lowest string minus
 * a margin, so lower-tuned instruments widen the range (and the analyser frame).
 */
export function detectionSettings(tuning: Tuning, refA4: number, sampleRate: number): DetectionSettings {
  const factor = 2 ** (RANGE_MARGIN_SEMITONES / 12)
  const lowest = noteToHz(Math.min(...tuning.strings), refA4)
  const highest = noteToHz(Math.max(...tuning.strings), refA4)
  const range: FrequencyRange = { minHz: lowest / factor, maxHz: Math.max(DEFAULT_MAX_HZ, highest * factor) }
  return { range, frameSize: requiredFrameSize(range.minHz, sampleRate) }
}

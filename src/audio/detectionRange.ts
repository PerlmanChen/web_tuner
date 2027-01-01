import { type FrequencyRange, requiredFrameSize } from '../dsp/detector'
import { noteToHz } from '../dsp/note'
import type { Tuning } from '../data/instruments'

/** Semitones of headroom below the lowest and above the highest string. */
export const RANGE_MARGIN_SEMITONES = 3
/** Chromatic mode covers A1 upward, enough for Cello C2 with margin. */
export const CHROMATIC_RANGE: FrequencyRange = { minHz: 55, maxHz: 2500 }
/** Upper limit used unless a tuning needs more. */
export const DEFAULT_MAX_HZ = 2500

export type DetectionSettings = { range: FrequencyRange; frameSize: number }

/**
 * Detection range for the current mode. In instrument mode the lower bound follows the
 * lowest string minus a margin, so lower custom tunings widen the range (and the frame).
 */
export function detectionSettings(tuning: Tuning | null, refA4: number, sampleRate: number): DetectionSettings {
  let range = CHROMATIC_RANGE
  if (tuning && tuning.strings.length > 0) {
    const factor = 2 ** (RANGE_MARGIN_SEMITONES / 12)
    const lowest = noteToHz(Math.min(...tuning.strings), refA4)
    const highest = noteToHz(Math.max(...tuning.strings), refA4)
    range = { minHz: lowest / factor, maxHz: Math.max(DEFAULT_MAX_HZ, highest * factor) }
  }
  return { range, frameSize: requiredFrameSize(range.minHz, sampleRate) }
}

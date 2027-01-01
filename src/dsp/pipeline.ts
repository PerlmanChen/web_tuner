import type { Tuning } from '../data/instruments'
import { detectionSettings, type DetectionSettings } from '../audio/detectionRange'
import { detect } from './detector'
import { createInTuneTracker } from './inTune'
import { createStringTracker, type StringTracker } from './nearestString'
import { centsBetween, hzToNote, midiToName, noteToHz } from './note'
import { createSmoother } from './smoothing'

/** Keep showing the last reading through short dropouts (e.g. a noisy frame) before going idle. */
export const DROPOUT_HOLD_MS = 200

export type PipelineConfig = {
  refA4: number
  /** null selects chromatic mode. */
  tuning: Tuning | null
  /** Manually selected string index, or null for automatic selection. */
  manualString: number | null
}

export type Reading = {
  hz: number
  /** Detected (nearest) note, e.g. "D3". */
  noteName: string
  /** Offset in cents from the target: nearest note (chromatic) or target string (instrument). */
  cents: number
  targetIndex: number | null
  targetName: string | null
  inTune: boolean
}

export type Pipeline = {
  configure(next: Partial<PipelineConfig>): void
  detection(sampleRate: number): DetectionSettings
  process(frame: Float32Array, sampleRate: number, timestampMs: number): Reading | null
  reset(): void
}

export function createPipeline(initial: PipelineConfig): Pipeline {
  let config = initial
  let stringsHz: number[] = []
  let labels: string[] = []
  let tracker: StringTracker = createStringTracker([])
  const smoother = createSmoother()
  const inTune = createInTuneTracker()
  let last: Reading | null = null
  let lastSeenMs = -Infinity

  const rebuild = () => {
    const strings = config.tuning?.strings ?? []
    stringsHz = strings.map((m) => noteToHz(m, config.refA4))
    labels = strings.map((m) => midiToName(m))
    tracker = createStringTracker(stringsHz)
  }

  const reset = () => {
    smoother.reset()
    tracker.reset()
    inTune.reset()
    last = null
    lastSeenMs = -Infinity
  }

  rebuild()

  return {
    reset,
    configure(next) {
      const changedTuning = 'tuning' in next && next.tuning !== config.tuning
      const changedRef = 'refA4' in next && next.refA4 !== config.refA4
      config = { ...config, ...next }
      if (changedTuning || changedRef) rebuild()
      if (changedTuning || 'manualString' in next) inTune.reset()
    },
    detection(sampleRate) {
      return detectionSettings(config.tuning, config.refA4, sampleRate)
    },
    process(frame, sampleRate, timestampMs) {
      const { range } = detectionSettings(config.tuning, config.refA4, sampleRate)
      const detected = detect(frame, sampleRate, range)
      if (!detected) {
        if (last && timestampMs - lastSeenMs <= DROPOUT_HOLD_MS) return last
        reset()
        return null
      }

      const hz = smoother.push(detected.hz)!
      const nearest = hzToNote(hz, config.refA4)
      let cents = nearest.cents
      let targetIndex: number | null = null

      if (config.tuning && stringsHz.length > 0) {
        const auto = tracker.push(hz)
        const manual = config.manualString
        targetIndex = manual !== null && manual >= 0 && manual < stringsHz.length ? manual : auto
        cents = centsBetween(hz, stringsHz[targetIndex!]!)
      }

      last = {
        hz,
        noteName: nearest.name,
        cents,
        targetIndex,
        targetName: targetIndex === null ? null : labels[targetIndex]!,
        inTune: inTune.push(cents, timestampMs),
      }
      lastSeenMs = timestampMs
      return last
    },
  }
}

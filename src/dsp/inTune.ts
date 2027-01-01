export const IN_TUNE_CENTS = 5
export const IN_TUNE_HOLD_MS = 500

export type InTuneTracker = {
  /** Feed the current offset (null when no pitch) with the frame timestamp in ms. */
  push(cents: number | null, timestampMs: number): boolean
  reset(): void
}

/** In tune once |cents| <= IN_TUNE_CENTS has held for IN_TUNE_HOLD_MS; cleared as soon as it leaves. */
export function createInTuneTracker(
  thresholdCents = IN_TUNE_CENTS,
  holdMs = IN_TUNE_HOLD_MS,
): InTuneTracker {
  let since: number | null = null

  return {
    reset() {
      since = null
    },
    push(cents, timestampMs) {
      if (cents === null || Math.abs(cents) > thresholdCents) {
        since = null
        return false
      }
      since ??= timestampMs
      return timestampMs - since >= holdMs
    },
  }
}

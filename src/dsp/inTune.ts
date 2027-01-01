/** 偏差在這個範圍內維持 IN_TUNE_HOLD_MS 才進入準確狀態。 */
export const IN_TUNE_ENTER_CENTS = 5
/** 進入準確狀態後，偏差超過這個範圍才離開（遲滯，避免邊界抖動時閃爍）。 */
export const IN_TUNE_EXIT_CENTS = 8
export const IN_TUNE_HOLD_MS = 500

export type InTuneTracker = {
  /** Feed the current offset (null when no pitch) with the frame timestamp in ms. */
  push(cents: number | null, timestampMs: number): boolean
  reset(): void
}

/**
 * In tune once |cents| <= enter has held for holdMs; stays in tune until |cents| > exit.
 * No pitch clears the state immediately.
 */
export function createInTuneTracker(
  enterCents = IN_TUNE_ENTER_CENTS,
  exitCents = IN_TUNE_EXIT_CENTS,
  holdMs = IN_TUNE_HOLD_MS,
): InTuneTracker {
  let inTune = false
  let since: number | null = null

  const reset = () => {
    inTune = false
    since = null
  }

  return {
    reset,
    push(cents, timestampMs) {
      if (cents === null) {
        reset()
        return false
      }
      const offset = Math.abs(cents)

      if (inTune) {
        if (offset > exitCents) reset()
        return inTune
      }

      if (offset > enterCents) {
        since = null
        return false
      }
      since ??= timestampMs
      inTune = timestampMs - since >= holdMs
      return inTune
    },
  }
}

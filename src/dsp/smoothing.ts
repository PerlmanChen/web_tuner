import { centsBetween, noteToHz } from './note'

export const MEDIAN_WINDOW = 5
/** EMA factor while the pitch is steady (change below ADAPT_CENTS). */
export const EMA_ALPHA_STEADY = 0.05
/** EMA factor while the pitch is moving, so real tuning changes show up quickly. */
export const EMA_ALPHA_MOVING = 0.3
export const ADAPT_CENTS = 3
/** A jump larger than this (cents) is a new note: skip the EMA lag and restart. */
export const JUMP_CENTS = 100

const ANCHOR_HZ = noteToHz(69)

export type Smoother = {
  /** Feed one estimate (or null when nothing was detected). Returns smoothed Hz or null. */
  push(hz: number | null): number | null
  reset(): void
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/**
 * Median of the last N estimates, then an adaptive EMA on the pitch in cents:
 * slow while steady (suppresses jitter), faster once the pitch really moves.
 */
export function createSmoother(
  window = MEDIAN_WINDOW,
  steadyAlpha = EMA_ALPHA_STEADY,
  movingAlpha = EMA_ALPHA_MOVING,
): Smoother {
  let history: number[] = []
  let ema: number | null = null

  const reset = () => {
    history = []
    ema = null
  }

  return {
    reset,
    push(hz) {
      if (hz === null) {
        reset()
        return null
      }
      history.push(hz)
      if (history.length > window) history.shift()

      const cents = centsBetween(median(history), ANCHOR_HZ)
      if (ema === null || Math.abs(cents - ema) > JUMP_CENTS) {
        ema = cents
        history = [hz]
      } else {
        const alpha = Math.abs(cents - ema) < ADAPT_CENTS ? steadyAlpha : movingAlpha
        ema = ema + alpha * (cents - ema)
      }
      return ANCHOR_HZ * 2 ** (ema / 1200)
    },
  }
}

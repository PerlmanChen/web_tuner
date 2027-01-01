import { centsBetween } from './note'

/** Frames a candidate must stay nearest before it becomes the target. */
export const SWITCH_FRAMES = 3
/** The current target must be at least this much farther (cents) than the candidate to switch. */
export const SWITCH_MARGIN_CENTS = 15

/** Index of the string nearest to `hz`, measured in cents. */
export function nearestStringIndex(hz: number, stringsHz: readonly number[]): number {
  let best = -1
  let bestDistance = Infinity
  stringsHz.forEach((f, i) => {
    const distance = Math.abs(centsBetween(hz, f))
    if (distance < bestDistance) {
      best = i
      bestDistance = distance
    }
  })
  return best
}

export type StringTracker = {
  /** Feed one pitch estimate; returns the current target string index, or null. */
  push(hz: number | null): number | null
  reset(): void
}

export function createStringTracker(
  stringsHz: readonly number[],
  switchFrames = SWITCH_FRAMES,
  marginCents = SWITCH_MARGIN_CENTS,
): StringTracker {
  let target: number | null = null
  let candidate: number | null = null
  let count = 0

  return {
    reset() {
      target = null
      candidate = null
      count = 0
    },
    push(hz) {
      if (hz === null || stringsHz.length === 0) return target
      const nearest = nearestStringIndex(hz, stringsHz)
      if (target === null) {
        target = nearest
        return target
      }
      if (nearest === target) {
        candidate = null
        count = 0
        return target
      }

      const currentDistance = Math.abs(centsBetween(hz, stringsHz[target]!))
      const nearestDistance = Math.abs(centsBetween(hz, stringsHz[nearest]!))
      if (currentDistance - nearestDistance < marginCents) {
        candidate = null
        count = 0
        return target
      }

      count = nearest === candidate ? count + 1 : 1
      candidate = nearest
      if (count >= switchFrames) {
        target = nearest
        candidate = null
        count = 0
      }
      return target
    },
  }
}

import { createInTuneTracker, IN_TUNE_HOLD_MS, type InTuneTracker } from './inTune'

const FRAME_MS = 1000 / 60

function feed(tracker: InTuneTracker, cents: number | null, fromMs: number, toMs: number): boolean {
  let result = false
  for (let t = fromMs; t <= toMs; t += FRAME_MS) result = tracker.push(cents, t)
  return result
}

describe('createInTuneTracker', () => {
  it('reports in tune after the offset stays within ±5 cents for 500 ms', () => {
    const t = createInTuneTracker()
    expect(t.push(3, 0)).toBe(false)
    expect(t.push(-4, 499)).toBe(false)
    expect(t.push(5, IN_TUNE_HOLD_MS)).toBe(true)
  })

  it('does not report in tune for a brief pass-through', () => {
    const t = createInTuneTracker()
    expect(feed(t, 2, 0, 400)).toBe(false)
    expect(t.push(20, 420)).toBe(false)
    expect(feed(t, 2, 440, 900)).toBe(false)
  })

  it('clears as soon as the offset exceeds ±5 cents', () => {
    const t = createInTuneTracker()
    expect(feed(t, 1, 0, 600)).toBe(true)
    expect(t.push(5.1, 620)).toBe(false)
    expect(t.push(1, 640)).toBe(false)
  })

  it('clears on no pitch and on reset', () => {
    const t = createInTuneTracker()
    feed(t, 0, 0, 600)
    expect(t.push(null, 620)).toBe(false)
    feed(t, 0, 700, 1300)
    t.reset()
    expect(t.push(0, 1320)).toBe(false)
  })
})

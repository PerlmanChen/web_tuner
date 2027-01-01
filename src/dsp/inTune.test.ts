import { createInTuneTracker, IN_TUNE_HOLD_MS, type InTuneTracker } from './inTune'

const FRAME_MS = 1000 / 60

function feed(tracker: InTuneTracker, cents: number | null, fromMs: number, toMs: number): boolean {
  let result = false
  for (let t = fromMs; t <= toMs; t += FRAME_MS) result = tracker.push(cents, t)
  return result
}

describe('createInTuneTracker', () => {
  it('偏差在 ±5 cents 內維持 500 ms 後回報準確', () => {
    const t = createInTuneTracker()
    expect(t.push(3, 0)).toBe(false)
    expect(t.push(-4, 499)).toBe(false)
    expect(t.push(5, IN_TUNE_HOLD_MS)).toBe(true)
  })

  it('短暫經過不回報準確', () => {
    const t = createInTuneTracker()
    expect(feed(t, 2, 0, 400)).toBe(false)
    expect(t.push(20, 420)).toBe(false)
    expect(feed(t, 2, 440, 900)).toBe(false)
  })

  it('偏差一超過 ±5 cents 立即清除', () => {
    const t = createInTuneTracker()
    expect(feed(t, 1, 0, 600)).toBe(true)
    expect(t.push(5.1, 620)).toBe(false)
    expect(t.push(1, 640)).toBe(false)
  })

  it('無音高與 reset 都會清除', () => {
    const t = createInTuneTracker()
    feed(t, 0, 0, 600)
    expect(t.push(null, 620)).toBe(false)
    feed(t, 0, 700, 1300)
    t.reset()
    expect(t.push(0, 1320)).toBe(false)
  })
})

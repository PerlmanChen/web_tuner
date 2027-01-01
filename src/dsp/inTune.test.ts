import {
  createInTuneTracker,
  IN_TUNE_ENTER_CENTS,
  IN_TUNE_EXIT_CENTS,
  IN_TUNE_HOLD_MS,
  type InTuneTracker,
} from './inTune'

const FRAME_MS = 1000 / 60

function feed(tracker: InTuneTracker, cents: number | null, fromMs: number, toMs: number): boolean {
  let result = false
  for (let t = fromMs; t <= toMs; t += FRAME_MS) result = tracker.push(cents, t)
  return result
}

/** 先讓 tracker 進入準確狀態，回傳下一個可用的時間點。 */
function enterInTune(tracker: InTuneTracker): number {
  expect(feed(tracker, 0, 0, 600)).toBe(true)
  return 620
}

describe('createInTuneTracker', () => {
  it('門檻為進入 ±5、離開 ±8 cents、維持 500 ms', () => {
    expect([IN_TUNE_ENTER_CENTS, IN_TUNE_EXIT_CENTS, IN_TUNE_HOLD_MS]).toEqual([5, 8, 500])
  })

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

  it('尚未進入準確時，介於 ±5 與 ±8 之間會重新計時', () => {
    const t = createInTuneTracker()
    expect(feed(t, 2, 0, 400)).toBe(false)
    expect(t.push(6, 420)).toBe(false)
    expect(feed(t, 2, 440, 900)).toBe(false)
  })

  it('已準確時偏差介於 ±5 與 ±8 cents 之間維持準確', () => {
    const t = createInTuneTracker()
    let now = enterInTune(t)
    for (const cents of [6, -7, 8, -8, 5.5]) {
      expect(t.push(cents, now)).toBe(true)
      now += FRAME_MS
    }
  })

  it('已準確時偏差超過 ±8 cents 立即清除', () => {
    const t = createInTuneTracker()
    const now = enterInTune(t)
    expect(t.push(8.1, now)).toBe(false)

    const u = createInTuneTracker()
    expect(u.push(-9, enterInTune(u))).toBe(false)
  })

  it('離開後回到 ±5 與 ±8 之間不會重新進入，要回到 ±5 內再維持 500 ms', () => {
    const t = createInTuneTracker()
    let now = enterInTune(t)
    expect(t.push(10, now)).toBe(false)
    now += FRAME_MS
    expect(feed(t, 7, now, now + 1000)).toBe(false)
    // 換成整數時間點，避免 (now + 500) - now 因浮點誤差算成 499.999…
    now = Math.ceil(now + 1000 + FRAME_MS)

    expect(t.push(1, now)).toBe(false)
    expect(t.push(1, now + IN_TUNE_HOLD_MS - 1)).toBe(false)
    expect(t.push(1, now + IN_TUNE_HOLD_MS)).toBe(true)
  })

  it('無音高與 reset 都會清除', () => {
    const t = createInTuneTracker()
    enterInTune(t)
    expect(t.push(null, 620)).toBe(false)
    feed(t, 0, 700, 1300)
    t.reset()
    expect(t.push(0, 1320)).toBe(false)
  })
})

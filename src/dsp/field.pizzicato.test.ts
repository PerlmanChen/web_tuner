import {
  dominantNote,
  loadFieldSamples,
  replayField,
  segmentAt,
  segments,
  timeToInTune,
} from '../test/fieldReplay'

/**
 * 回歸測試：2027-01-01 小提琴撥奏實測（MacBook Air 內建麥克風，76 秒）。
 * 重播實測的音高軌跡，鎖住目前已驗證正確的行為。
 * 時間點對照實測紀錄：
 *   6.4s / 8.0s  A4          40.5s A4
 *   14.9–19.5s   D4          33.9s G3
 *   19.8–23.6s   G3          36.2s D4 → 38.6s 換到 A4
 *   24.9s / 26.9s / 42.2s / 46.6s  E5 偏高（弦本身沒調準）
 *   50.7s E5 偏低、54.6s E5 調準
 */
const samples = loadFieldSamples('src/test/fixtures/field/violin-pizzicato.jsonl')
const frames = replayField(samples)
const all = segments(frames)

/** 500 ms 維持時間加上重建與 frame 對齊的容許值。 */
const GREEN_WITHIN_MS = 600

describe('實測回歸：小提琴撥奏', () => {
  it('四條空弦都辨識為正確的音名', () => {
    expect(dominantNote(segmentAt(all, 6500))).toBe('A4')
    expect(dominantNote(segmentAt(all, 15500))).toBe('D4')
    expect(dominantNote(segmentAt(all, 34000))).toBe('G3')
    expect(dominantNote(segmentAt(all, 25000))).toBe('E5')
  })

  it('目標弦跟著實際撥的弦', () => {
    const targetAt = (t: number) => frames.find((f) => f.t >= t && f.reading)!.reading!.targetName
    expect(targetAt(6500)).toBe('A4')
    expect(targetAt(16000)).toBe('D4')
    expect(targetAt(20500)).toBe('G3')
    expect(targetAt(25000)).toBe('E5')
  })

  it('換弦後三個 frame 內切到新的目標弦', () => {
    // 38.6s 由 D4 換到 A4
    const after = frames.filter((f) => f.t >= 38600 && f.t <= 38700 && f.reading)
    expect(after.slice(3).every((f) => f.reading!.targetName === 'A4')).toBe(true)
  })

  it('音準正確的弦進入 ±5 cents 後 600 ms 內變綠', () => {
    for (const t of [6500, 15500, 34000, 54700]) {
      const ms = timeToInTune(segmentAt(all, t))
      expect(ms, `${t} ms`).not.toBeNull()
      expect(ms!, `${t} ms`).toBeLessThanOrEqual(GREEN_WITHIN_MS)
    }
  })

  it('E 弦偏高時不會變綠，並提示調低', () => {
    for (const t of [25000, 27000, 42300]) {
      const segment = segmentAt(all, t)
      expect(segment.frames.some((f) => f.reading!.inTune), `${t} ms`).toBe(false)
      expect(segment.frames.at(-1)!.reading!.cents, `${t} ms`).toBeGreaterThan(5)
    }
  })

  it('E 弦偏低時不會變綠', () => {
    const segment = segmentAt(all, 51000)
    expect(segment.frames.some((f) => f.reading!.inTune)).toBe(false)
    expect(segment.frames.at(-1)!.reading!.cents).toBeLessThan(-5)
  })

  it('穩定撥奏時偏差在 ±5 附近晃動不會閃回紅色', () => {
    // 19.8–21.5s 的 G3：實測在 21.1s 跳到 +5 cents，仍應維持綠色
    const segment = segmentAt(all, 20800)
    const green = segment.frames.filter((f) => f.t >= 20800 && f.t <= 21500)
    expect(green.length).toBeGreaterThan(0)
    expect(green.every((f) => f.reading!.inTune)).toBe(true)
  })

  it('穩定時顯示的偏差變動不超過 2 cents', () => {
    const steady = frames.filter((f) => f.t >= 16000 && f.t <= 16700 && f.reading)
    const cents = steady.map((f) => f.reading!.cents)
    expect(Math.max(...cents) - Math.min(...cents)).toBeLessThanOrEqual(2)
  })
})

import { loadFieldSamples, type ReplayFrame, replayWav } from '../test/fieldReplay'

/**
 * 回歸測試：2027-01-01 小提琴弓奏實測，MacBook Air 內建麥克風的原始錄音（24 kHz、16-bit）。
 * 與撥奏的回歸測試不同，這裡重播的是真實琴聲，偵測器也一起受測。
 *
 * violin-bowed-open-strings.wav（59 s）
 *   0.5–10.5s G3 長弓（前 1.2s 還在調）、13.0–26.0s D4 長弓、27.7–43.1s A4 長弓、48.9–57.5s E5 長弓
 *   26.2s 左右 D→A 換弦、58.6s 左右 E→G 換弦
 * violin-bowed-detune-crossing.wav（56 s）
 *   3.0–17.5s D 弦轉鬆再調回（經過 C4、C#4）
 *   31.0s 之後 G/D/A/E 快速換弦
 */
const OPEN = 'src/test/fixtures/field/violin-bowed-open-strings.wav'
const CROSSING = 'src/test/fixtures/field/violin-bowed-detune-crossing.wav'

const open = replayWav(OPEN)
const crossing = replayWav(CROSSING)

const LONG_BOWS = [
  // 開頭還在調弦與漂移（−18 → +4 cents），從 3.0 s 拉穩之後算起
  { note: 'G3', from: 3000, to: 10500, minGreen: 0.85 },
  { note: 'D4', from: 13000, to: 26000, minGreen: 0.95 },
  // A 弦實際約 +6 cents，剛好在進入門檻外側，靠遲滯維持綠色，所以比例較低
  { note: 'A4', from: 27700, to: 43100, minGreen: 0.6 },
  { note: 'E5', from: 48900, to: 57500, minGreen: 0.8 },
] as const

const between = (frames: readonly ReplayFrame[], from: number, to: number) =>
  frames.filter((f) => f.t >= from && f.t <= to)
const voiced = (frames: readonly ReplayFrame[]) => frames.filter((f) => f.reading !== null)
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)]!

/** 偏差超過 100 cents 的 frame：偵測錯誤，或目標弦還沒跟上。 */
const isGlitch = (f: ReplayFrame) => f.reading !== null && Math.abs(f.reading.cents) > 100

function longestGlitchMs(frames: readonly ReplayFrame[]): number {
  let run = 0
  let longest = 0
  for (const f of frames) {
    run = isGlitch(f) ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  return (longest * 1000) / 60
}

describe('實測回歸：小提琴弓奏空弦', () => {
  it.each(LONG_BOWS)('$note 長弓的音名與目標弦都正確', ({ note, from, to }) => {
    const frames = voiced(between(open, from, to))
    expect(frames.length).toBeGreaterThan(300)
    expect(frames.every((f) => f.reading!.noteName === note)).toBe(true)
    expect(frames.every((f) => f.reading!.targetName === note)).toBe(true)
  })

  it.each(LONG_BOWS)('$note 長弓期間（含換弓）不會斷訊', ({ from, to }) => {
    expect(between(open, from, to).filter((f) => f.reading === null)).toEqual([])
  })

  it.each(LONG_BOWS)('$note 長弓期間沒有偏差超過 100 cents 的錯誤讀數', ({ from, to }) => {
    expect(between(open, from, to).filter(isGlitch)).toEqual([])
  })

  it.each(LONG_BOWS)('$note 長弓多數時間穩定：每秒抖動中位數 ≤3 cents，最差的一秒 ≤7 cents', ({ from, to }) => {
    // 抖動 = 每 1 秒內 90% 的讀數偏離該秒中位數的幅度。以 1 秒為窗，排除拉奏中的緩慢漂移。
    // 實測：每秒抖動中位數 1.3–2.6 cents，最差的一秒 4.7–5.8 cents（多半是換弓那一下）。
    const jitter: number[] = []
    for (let start = from; start + 1000 <= to; start += 1000) {
      const cents = voiced(between(open, start, start + 1000)).map((f) => f.reading!.cents)
      const mid = median(cents)
      const deviations = cents.map((c) => Math.abs(c - mid)).sort((a, b) => a - b)
      jitter.push(deviations[Math.floor(deviations.length * 0.9)]!)
    }
    expect(median(jitter)).toBeLessThanOrEqual(3)
    expect(Math.max(...jitter)).toBeLessThanOrEqual(7)
  })

  it.each(LONG_BOWS)('$note 長弓綠色比例至少 $minGreen', ({ from, to, minGreen }) => {
    const frames = voiced(between(open, from, to))
    const green = frames.filter((f) => f.reading!.inTune).length
    expect(green / frames.length).toBeGreaterThanOrEqual(minGreen)
  })

  it('換弦造成的錯誤讀數不超過 600 ms', () => {
    // 目前最長約 517 ms（D→A 換弦時兩條弦同時振動，屬於複音，偵測器本來就不處理）
    expect(longestGlitchMs(open)).toBeLessThanOrEqual(600)
  })
})

describe('實測回歸：小提琴弓奏調弦與快速換弦', () => {
  it('D 弦轉鬆再調回時，音名依序經過 C4、C#4 回到 D4，目標弦維持 D4', () => {
    const frames = voiced(between(crossing, 3000, 17500))
    const notes = frames.map((f) => f.reading!.noteName)
    const firstC = notes.indexOf('C4')
    const firstCSharp = notes.indexOf('C#4', firstC)
    const backToD = notes.indexOf('D4', firstCSharp)
    expect(firstC).toBeGreaterThanOrEqual(0)
    expect(firstCSharp).toBeGreaterThan(firstC)
    expect(backToD).toBeGreaterThan(firstCSharp)
    expect(frames.every((f) => f.reading!.targetName === 'D4')).toBe(true)
  })

  it('調回準確後會變綠', () => {
    const frames = voiced(between(crossing, 17500, 20000))
    expect(frames.some((f) => f.reading!.inTune && f.reading!.targetName === 'D4')).toBe(true)
  })

  it('快速換弦時四條弦都偵測得到', () => {
    const notes = new Set(voiced(between(crossing, 31000, 56000)).map((f) => f.reading!.noteName))
    for (const note of ['G3', 'D4', 'A4', 'E5']) expect(notes).toContain(note)
  })

  it('快速換弦時錯誤讀數的比例不超過 10%', () => {
    // 目前約 6.7%，都集中在換弦瞬間
    const frames = voiced(crossing)
    expect(frames.filter(isGlitch).length / frames.length).toBeLessThanOrEqual(0.1)
  })

  it('快速換弦時單次錯誤讀數不超過 300 ms', () => {
    // 目前最長約 233 ms
    expect(longestGlitchMs(between(crossing, 31000, 56000))).toBeLessThanOrEqual(300)
  })
})

/**
 * 離線重播必須與錄音當下瀏覽器畫面上的讀數一致，否則以上測試驗證的就不是使用者實際看到的行為。
 * 實測：有無音高一致 99.5% / 97.8%，兩邊都有音高時音名一致 100% / 95.6%（後者差異集中在換弦瞬間）。
 */
describe('實測回歸：離線重播與瀏覽器實測一致', () => {
  const cases = [
    {
      name: 'violin-bowed-open-strings',
      readings: 'src/test/fixtures/field/violin-bowed-open-strings.jsonl',
      frames: open,
      minVoiced: 0.98,
      minNote: 0.99,
    },
    {
      name: 'violin-bowed-detune-crossing',
      readings: 'src/test/fixtures/field/violin-bowed-detune-crossing.jsonl',
      frames: crossing,
      minVoiced: 0.95,
      minNote: 0.92,
    },
  ]

  it.each(cases)('$name 的有無音高判斷與瀏覽器一致', ({ readings, frames, minVoiced }) => {
    const browser = loadFieldSamples(readings)
    let agree = 0
    let either = 0
    for (const sample of browser) {
      const frame = frames.find((f) => f.t >= sample.t)
      if (!frame) continue
      const inBrowser = sample.tone !== 'idle'
      const inReplay = frame.reading !== null
      if (inBrowser || inReplay) either++
      if (inBrowser && inReplay) agree++
    }
    expect(agree / either).toBeGreaterThanOrEqual(minVoiced)
  })

  it.each(cases)('$name 兩邊都有音高時音名一致', ({ readings, frames, minNote }) => {
    const browser = loadFieldSamples(readings)
    let same = 0
    let both = 0
    for (const sample of browser) {
      const frame = frames.find((f) => f.t >= sample.t)
      if (!frame?.reading || sample.tone === 'idle') continue
      both++
      if (frame.reading.noteName === sample.note) same++
    }
    expect(both).toBeGreaterThan(300)
    expect(same / both).toBeGreaterThanOrEqual(minNote)
  })
})

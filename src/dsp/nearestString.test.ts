import { createStringTracker, nearestStringIndex, SWITCH_FRAMES } from './nearestString'
import { noteToHz } from './note'

const GUITAR = [40, 45, 50, 55, 59, 64].map((m) => noteToHz(m)) // E2 A2 D3 G3 B3 E4
const A2 = 1
const D3 = 2
const midpoint = (a: number, b: number) => Math.sqrt(a * b)

describe('nearestStringIndex', () => {
  it('Guitar Standard 下 112 Hz 選到 A2', () => {
    expect(nearestStringIndex(112, GUITAR)).toBe(A2)
  })

  it('146.8 Hz 附近選到 D3，並處理 re-entrant 順序', () => {
    expect(nearestStringIndex(147, GUITAR)).toBe(D3)
    const ukulele = [67, 60, 64, 69].map((m) => noteToHz(m)) // G4 C4 E4 A4
    expect(nearestStringIndex(392, ukulele)).toBe(0)
    expect(nearestStringIndex(262, ukulele)).toBe(1)
  })

  it('空調弦回傳 -1', () => {
    expect(nearestStringIndex(440, [])).toBe(-1)
  })
})

describe('createStringTracker', () => {
  it('第一個估計值直接取最近的弦', () => {
    expect(createStringTracker(GUITAR).push(112)).toBe(A2)
  })

  it('音高在中點附近擺動時不切換', () => {
    const t = createStringTracker(GUITAR)
    const mid = midpoint(GUITAR[A2]!, GUITAR[D3]!)
    t.push(GUITAR[A2]!)
    for (let i = 0; i < 50; i++) {
      expect(t.push(mid * 2 ** ((i % 2 ? 6 : -6) / 1200))).toBe(A2)
    }
  })

  it('少於 SWITCH_FRAMES 個 frame 不切換', () => {
    const t = createStringTracker(GUITAR)
    t.push(GUITAR[A2]!)
    for (let i = 0; i < SWITCH_FRAMES - 1; i++) expect(t.push(GUITAR[D3]!)).toBe(A2)
    expect(t.push(GUITAR[A2]!)).toBe(A2)
    for (let i = 0; i < SWITCH_FRAMES - 1; i++) expect(t.push(GUITAR[D3]!)).toBe(A2)
  })

  it('明顯更近的弦連續 SWITCH_FRAMES 個 frame 後切換', () => {
    const t = createStringTracker(GUITAR)
    t.push(GUITAR[A2]!)
    for (let i = 0; i < SWITCH_FRAMES - 1; i++) t.push(GUITAR[D3]!)
    expect(t.push(GUITAR[D3]!)).toBe(D3)
  })

  it('null 輸入維持目標，reset 後清除', () => {
    const t = createStringTracker(GUITAR)
    t.push(112)
    expect(t.push(null)).toBe(A2)
    t.reset()
    expect(t.push(GUITAR[D3]!)).toBe(D3)
  })

  it('空調弦回傳 null', () => {
    expect(createStringTracker([]).push(440)).toBeNull()
  })
})

import { createStringTracker, nearestStringIndex, SWITCH_FRAMES } from './nearestString'
import { noteToHz } from './note'

const GUITAR = [40, 45, 50, 55, 59, 64].map((m) => noteToHz(m)) // E2 A2 D3 G3 B3 E4
const A2 = 1
const D3 = 2
const midpoint = (a: number, b: number) => Math.sqrt(a * b)

describe('nearestStringIndex', () => {
  it('picks A2 for 112 Hz on Guitar Standard', () => {
    expect(nearestStringIndex(112, GUITAR)).toBe(A2)
  })

  it('picks D3 near 146.8 Hz and handles re-entrant order', () => {
    expect(nearestStringIndex(147, GUITAR)).toBe(D3)
    const ukulele = [67, 60, 64, 69].map((m) => noteToHz(m)) // G4 C4 E4 A4
    expect(nearestStringIndex(392, ukulele)).toBe(0)
    expect(nearestStringIndex(262, ukulele)).toBe(1)
  })

  it('returns -1 for an empty tuning', () => {
    expect(nearestStringIndex(440, [])).toBe(-1)
  })
})

describe('createStringTracker', () => {
  it('takes the nearest string on the first estimate', () => {
    expect(createStringTracker(GUITAR).push(112)).toBe(A2)
  })

  it('does not switch while the pitch oscillates around a midpoint', () => {
    const t = createStringTracker(GUITAR)
    const mid = midpoint(GUITAR[A2]!, GUITAR[D3]!)
    t.push(GUITAR[A2]!)
    for (let i = 0; i < 50; i++) {
      expect(t.push(mid * 2 ** ((i % 2 ? 6 : -6) / 1200))).toBe(A2)
    }
  })

  it('does not switch for fewer than SWITCH_FRAMES frames', () => {
    const t = createStringTracker(GUITAR)
    t.push(GUITAR[A2]!)
    for (let i = 0; i < SWITCH_FRAMES - 1; i++) expect(t.push(GUITAR[D3]!)).toBe(A2)
    expect(t.push(GUITAR[A2]!)).toBe(A2)
    for (let i = 0; i < SWITCH_FRAMES - 1; i++) expect(t.push(GUITAR[D3]!)).toBe(A2)
  })

  it('switches after SWITCH_FRAMES consecutive frames on a clearly nearer string', () => {
    const t = createStringTracker(GUITAR)
    t.push(GUITAR[A2]!)
    for (let i = 0; i < SWITCH_FRAMES - 1; i++) t.push(GUITAR[D3]!)
    expect(t.push(GUITAR[D3]!)).toBe(D3)
  })

  it('keeps the target on null input and clears it on reset', () => {
    const t = createStringTracker(GUITAR)
    t.push(112)
    expect(t.push(null)).toBe(A2)
    t.reset()
    expect(t.push(GUITAR[D3]!)).toBe(D3)
  })

  it('returns null for an empty tuning', () => {
    expect(createStringTracker([]).push(440)).toBeNull()
  })
})

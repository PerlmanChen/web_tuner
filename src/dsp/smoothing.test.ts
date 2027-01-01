import { centsBetween } from './note'
import { createSmoother } from './smoothing'

const at = (base: number, cents: number) => base * 2 ** (cents / 1200)

describe('createSmoother', () => {
  it('passes the first estimate through unchanged', () => {
    const s = createSmoother()
    expect(s.push(220)).toBeCloseTo(220, 8)
  })

  it('keeps the displayed offset within 2 cents for ±3 cent fluctuations', () => {
    const s = createSmoother()
    let seed = 7
    const out: number[] = []
    for (let i = 0; i < 400; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      const jitter = ((seed / 0xffffffff) * 2 - 1) * 3
      const v = s.push(at(196, jitter))
      if (i >= 20) out.push(centsBetween(v!, 196))
    }
    expect(Math.max(...out) - Math.min(...out)).toBeLessThanOrEqual(2)
  })

  it('also stays steady for an alternating ±3 cent pattern', () => {
    const s = createSmoother()
    const out: number[] = []
    for (let i = 0; i < 100; i++) {
      const v = s.push(at(440, i % 2 ? 3 : -3))
      if (i >= 10) out.push(centsBetween(v!, 440))
    }
    expect(Math.max(...out) - Math.min(...out)).toBeLessThanOrEqual(2)
  })

  it('rejects a single outlier via the median', () => {
    const s = createSmoother()
    for (let i = 0; i < 6; i++) s.push(330)
    const v = s.push(660)
    expect(Math.abs(centsBetween(v!, 330))).toBeLessThan(1)
  })

  it('settles on a 10 cent step within about half a second at 60 fps', () => {
    const s = createSmoother()
    for (let i = 0; i < 20; i++) s.push(440)
    let frames = 0
    while (Math.abs(centsBetween(s.push(at(440, 10))!, 440) - 10) > 1) frames++
    expect(frames).toBeLessThan(30)
  })

  it('follows a slow drift', () => {
    const s = createSmoother()
    let last = 0
    for (let c = 0; c <= 40; c++) last = s.push(at(440, c))!
    expect(centsBetween(last, 440)).toBeGreaterThan(30)
  })

  it('restarts immediately on a large jump to a new note', () => {
    const s = createSmoother()
    for (let i = 0; i < 10; i++) s.push(220)
    s.push(330)
    s.push(330)
    const v = s.push(330) // median flips to 330 on the third frame
    expect(v).toBeCloseTo(330, 6)
  })

  it('resets on null and on reset()', () => {
    const s = createSmoother()
    s.push(440)
    expect(s.push(null)).toBeNull()
    expect(s.push(300)).toBeCloseTo(300, 8)
    s.reset()
    expect(s.push(500)).toBeCloseTo(500, 8)
  })

  it('averages the two middle values for an even window', () => {
    const s = createSmoother(2, 1, 1)
    s.push(440)
    const v = s.push(at(440, 10))
    expect(centsBetween(v!, 440)).toBeCloseTo(5, 1)
  })
})

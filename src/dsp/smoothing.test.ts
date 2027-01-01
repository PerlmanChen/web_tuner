import { centsBetween } from './note'
import { createSmoother } from './smoothing'

const at = (base: number, cents: number) => base * 2 ** (cents / 1200)

describe('createSmoother', () => {
  it('第一個估計值原樣輸出', () => {
    const s = createSmoother()
    expect(s.push(220)).toBeCloseTo(220, 8)
  })

  it('±3 cents 抖動下顯示偏差變動不超過 2 cents', () => {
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

  it('±3 cents 交替變化時同樣維持穩定', () => {
    const s = createSmoother()
    const out: number[] = []
    for (let i = 0; i < 100; i++) {
      const v = s.push(at(440, i % 2 ? 3 : -3))
      if (i >= 10) out.push(centsBetween(v!, 440))
    }
    expect(Math.max(...out) - Math.min(...out)).toBeLessThanOrEqual(2)
  })

  it('以中位數濾掉單一離群值', () => {
    const s = createSmoother()
    for (let i = 0; i < 6; i++) s.push(330)
    const v = s.push(660)
    expect(Math.abs(centsBetween(v!, 330))).toBeLessThan(1)
  })

  it('60 fps 下 10 cents 階躍約半秒內收斂', () => {
    const s = createSmoother()
    for (let i = 0; i < 20; i++) s.push(440)
    let frames = 0
    while (Math.abs(centsBetween(s.push(at(440, 10))!, 440) - 10) > 1) frames++
    expect(frames).toBeLessThan(30)
  })

  it('跟隨緩慢漂移', () => {
    const s = createSmoother()
    let last = 0
    for (let c = 0; c <= 40; c++) last = s.push(at(440, c))!
    expect(centsBetween(last, 440)).toBeGreaterThan(30)
  })

  it('大幅跳到新音時立即重置', () => {
    const s = createSmoother()
    for (let i = 0; i < 10; i++) s.push(220)
    s.push(330)
    s.push(330)
    const v = s.push(330) // median flips to 330 on the third frame
    expect(v).toBeCloseTo(330, 6)
  })

  it('null 與 reset() 都會重置', () => {
    const s = createSmoother()
    s.push(440)
    expect(s.push(null)).toBeNull()
    expect(s.push(300)).toBeCloseTo(300, 8)
    s.reset()
    expect(s.push(500)).toBeCloseTo(500, 8)
  })

  it('偶數視窗取中間兩個值的平均', () => {
    const s = createSmoother(2, 1, 1)
    s.push(440)
    const v = s.push(at(440, 10))
    expect(centsBetween(v!, 440)).toBeCloseTo(5, 1)
  })
})

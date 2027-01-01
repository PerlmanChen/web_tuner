import { cn } from './utils'

describe('cn', () => {
  it('合併 class 名稱並忽略空值', () => {
    const hidden = false
    expect(cn('a', hidden && 'b', undefined, ['c', null], { d: true, e: false })).toBe('a c d')
  })

  it('後面的 Tailwind utility 蓋過前面衝突的同類', () => {
    expect(cn('px-2 text-sm', 'px-4')).toBe('text-sm px-4')
    expect(cn('bg-background', 'bg-card')).toBe('bg-card')
  })

  it('沒有輸入時回傳空字串', () => {
    expect(cn()).toBe('')
  })
})

import { renderHook } from '@testing-library/react'
import { isWakeLockSupported, useWakeLock, type WakeLockSentinel } from './useWakeLock'

function fakeNavigator(request?: () => Promise<WakeLockSentinel>) {
  return { wakeLock: request ? { request } : undefined } as unknown as Navigator
}

function fakeSentinel(): WakeLockSentinel & { release: ReturnType<typeof vi.fn> } {
  return { released: false, release: vi.fn(async () => undefined) }
}

describe('useWakeLock', () => {
  it('支援時在啟用期間取得 wake lock，停用時釋放', async () => {
    const sentinel = fakeSentinel()
    const request = vi.fn(async () => sentinel)
    const nav = fakeNavigator(request)

    const { rerender, unmount } = renderHook(({ active }) => useWakeLock(active, nav), {
      initialProps: { active: true },
    })
    await vi.waitFor(() => expect(request).toHaveBeenCalledWith('screen'))

    rerender({ active: false })
    expect(sentinel.release).toHaveBeenCalled()
    unmount()
  })

  it('未啟用時不要求 wake lock', () => {
    const request = vi.fn()
    renderHook(() => useWakeLock(false, fakeNavigator(request as never)))
    expect(request).not.toHaveBeenCalled()
  })

  it('瀏覽器不支援時不丟錯', () => {
    expect(isWakeLockSupported(fakeNavigator())).toBe(false)
    expect(() => renderHook(() => useWakeLock(true, fakeNavigator()))).not.toThrow()
    expect(() => renderHook(() => useWakeLock(true, undefined))).not.toThrow()
  })

  it('要求被拒絕時只是略過', async () => {
    const request = vi.fn(async () => {
      throw new DOMException('denied', 'NotAllowedError')
    })
    const { unmount } = renderHook(() => useWakeLock(true, fakeNavigator(request)))
    await vi.waitFor(() => expect(request).toHaveBeenCalled())
    expect(() => unmount()).not.toThrow()
  })

  it('unmount 後才回來的 sentinel 會被釋放', async () => {
    const sentinel = fakeSentinel()
    let resolve: (s: WakeLockSentinel) => void = () => undefined
    const request = vi.fn(() => new Promise<WakeLockSentinel>((r) => (resolve = r)))
    const { unmount } = renderHook(() => useWakeLock(true, fakeNavigator(request)))
    await vi.waitFor(() => expect(request).toHaveBeenCalled())

    unmount()
    resolve(sentinel)
    await vi.waitFor(() => expect(sentinel.release).toHaveBeenCalled())
  })

  it('分頁切回前景時重新取得', async () => {
    const request = vi.fn(async () => ({ released: true, release: vi.fn(async () => undefined) }))
    renderHook(() => useWakeLock(true, fakeNavigator(request)))
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))

    document.dispatchEvent(new Event('visibilitychange'))
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  })
})

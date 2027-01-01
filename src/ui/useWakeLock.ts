import { useEffect, useRef } from 'react'

type WakeLockNavigator = Navigator & {
  wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinel> }
}

export type WakeLockSentinel = {
  released?: boolean
  release(): Promise<void>
  addEventListener?(type: 'release', listener: () => void): void
}

export const isWakeLockSupported = (nav: Navigator | undefined = globalThis.navigator): boolean =>
  typeof (nav as WakeLockNavigator | undefined)?.wakeLock?.request === 'function'

/**
 * Keeps the screen awake while `active`, where the browser supports it.
 * Unsupported browsers and rejected requests are ignored: tuning must still work.
 */
export function useWakeLock(active: boolean, nav: Navigator | undefined = globalThis.navigator): void {
  const sentinelRef = useRef<WakeLockSentinel | null>(null)

  useEffect(() => {
    if (!active || !isWakeLockSupported(nav)) return
    let cancelled = false

    const acquire = async () => {
      try {
        const sentinel = await (nav as WakeLockNavigator).wakeLock!.request('screen')
        if (cancelled) {
          void sentinel.release()
          return
        }
        sentinelRef.current = sentinel
      } catch {
        // 取得失敗（例如分頁在背景或使用者設定不允許）就放棄，不影響調音功能。
      }
    }
    void acquire()

    // 分頁切回前景時系統會自動釋放 wake lock，需要重新取得。
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && sentinelRef.current?.released !== false) void acquire()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      void sentinelRef.current?.release()
      sentinelRef.current = null
    }
  }, [active, nav])
}

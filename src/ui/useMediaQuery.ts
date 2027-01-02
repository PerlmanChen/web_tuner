import { useCallback, useSyncExternalStore } from 'react'

/** 桌機版面的斷點：寬度至少 900 px 時改用固定的 side menu。 */
export const WIDE_QUERY = '(min-width: 900px)'

/** 追蹤 media query；瀏覽器不支援 matchMedia（例如 jsdom）時視為不成立。 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof globalThis.matchMedia !== 'function') return () => undefined
      const list = globalThis.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  const getSnapshot = () => typeof globalThis.matchMedia === 'function' && globalThis.matchMedia(query).matches
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

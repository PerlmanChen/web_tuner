import { act } from '@testing-library/react'

/**
 * 可控的 matchMedia：只支援 (min-width: Npx) 與 (max-width: Npx)，足以測試版面斷點。
 * 預設為手機寬度 360 px；桌機案例用 setViewportWidth 切換，並會通知已註冊的 listener。
 */
let width = 360
const lists = new Set<{ query: string; listeners: Set<(e: MediaQueryListEvent) => void> }>()

function evaluate(query: string): boolean {
  const min = /\(min-width:\s*(\d+)px\)/.exec(query)
  const max = /\(max-width:\s*(\d+)px\)/.exec(query)
  if (min && width < Number(min[1])) return false
  if (max && width > Number(max[1])) return false
  return Boolean(min || max)
}

export function installMatchMedia() {
  globalThis.matchMedia = ((query: string) => {
    const entry = { query, listeners: new Set<(e: MediaQueryListEvent) => void>() }
    lists.add(entry)
    return {
      get matches() {
        return evaluate(query)
      },
      media: query,
      onchange: null,
      addEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => entry.listeners.add(fn),
      removeEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => entry.listeners.delete(fn),
      addListener: (fn: (e: MediaQueryListEvent) => void) => entry.listeners.add(fn),
      removeListener: (fn: (e: MediaQueryListEvent) => void) => entry.listeners.delete(fn),
      dispatchEvent: () => true,
    } as unknown as MediaQueryList
  }) as typeof globalThis.matchMedia
}

export function setViewportWidth(next: number) {
  width = next
  act(() => {
    for (const entry of lists) {
      const event = { matches: evaluate(entry.query), media: entry.query } as MediaQueryListEvent
      entry.listeners.forEach((fn) => fn(event))
    }
  })
}

export function resetViewport() {
  width = 360
  lists.clear()
}

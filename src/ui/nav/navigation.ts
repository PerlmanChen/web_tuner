import { createContext, useContext } from 'react'
import type { Route } from './routes'

export type Navigation = {
  route: Route
  /** 寬度 ≥ 900 px：固定顯示 side menu，不使用 ☰ 與全頁選單。 */
  wide: boolean
  menuOpen: boolean
  navigate(route: Route): void
  /** 傳入開啟選單的按鈕，關閉選單時焦點回到它。 */
  openMenu(opener?: HTMLElement | null): void
}

export const NavigationContext = createContext<Navigation | null>(null)

export function useNavigation(): Navigation {
  const navigation = useContext(NavigationContext)
  if (!navigation) throw new Error('useNavigation must be used within AppShell.')
  return navigation
}

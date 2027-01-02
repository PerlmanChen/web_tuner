import { createContext, useContext } from 'react'
import type { Route } from './routes'

export type Navigation = {
  route: Route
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

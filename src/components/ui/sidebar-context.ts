// 來源：https://ui.shadcn.com/r/styles/new-york-v4/sidebar.json（MIT），取得日期 2027-01-01。
// 修改：context 拆到獨立檔；移除行動版狀態（小螢幕改用全螢幕 Dialog，不用 Sheet）。
import { createContext, useContext } from 'react'

export type SidebarContextValue = {
  state: 'expanded' | 'collapsed'
  open: boolean
  setOpen(open: boolean): void
  toggleSidebar(): void
}

export const SidebarContext = createContext<SidebarContextValue | null>(null)

export function useSidebar(): SidebarContextValue {
  const context = useContext(SidebarContext)
  if (!context) throw new Error('useSidebar must be used within a SidebarProvider.')
  return context
}

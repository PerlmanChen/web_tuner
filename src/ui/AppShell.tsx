import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { useI18n } from '../data/i18n/context'
import type { UpdateApi } from '../pwa/updates'
import { useServiceWorkerUpdate } from '../pwa/updates'
import { AppSidebar } from './nav/AppSidebar'
import { MenuDialog } from './nav/MenuDialog'
import { type Navigation, NavigationContext } from './nav/navigation'
import { DEFAULT_ROUTE, PAGE_TITLE_ID, type Route } from './nav/routes'
import { noticeClass } from './notice'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { SettingsPage } from './pages/SettingsPage'
import { TunerPage } from './pages/TunerPage'
import { UpdateNotice } from './UpdateNotice'
import type { SettingsApi } from './useSettings'
import { useMediaQuery, WIDE_QUERY } from './useMediaQuery'
import type { TunerDeps } from './useTuner'

type Props = { settingsApi: SettingsApi; tunerDeps?: TunerDeps; updateApi?: UpdateApi }

/**
 * 目前功能只放在記憶體（design 決策 2），重新載入一律回到調音頁面。
 * 只掛載目前的頁面（決策 5）。寬度 ≥ 900 px 時改用固定的 side menu（決策 3）。
 */
export function AppShell({ settingsApi, tunerDeps, updateApi }: Props) {
  const { t } = useI18n()
  const { settings, storageStatus, update } = settingsApi
  const [route, setRoute] = useState<Route>(DEFAULT_ROUTE)
  const [menuOpen, setMenuOpen] = useState(false)
  const updateState = useServiceWorkerUpdate(updateApi)
  const pendingFocus = useRef(false)
  const openerRef = useRef<HTMLElement | null>(null)
  const wide = useMediaQuery(WIDE_QUERY)

  // 跨越斷點時一律關閉全頁選單（render 期間依前一次的值調整 state）
  const [prevWide, setPrevWide] = useState(wide)
  if (wide !== prevWide) {
    setPrevWide(wide)
    setMenuOpen(false)
  }

  const navigate = useCallback((next: Route) => {
    setMenuOpen(false)
    if (next === route) {
      // 路由沒變不會觸發下面的 effect；選單的 onCloseAutoFocus 也已略過，所以直接把焦點交給標題
      requestAnimationFrame(() => document.getElementById(PAGE_TITLE_ID)?.focus())
      return
    }
    pendingFocus.current = true
    setRoute(next)
  }, [route])
  const openMenu = useCallback((opener?: HTMLElement | null) => {
    openerRef.current = opener ?? null
    setMenuOpen(true)
  }, [])

  // 換頁後把焦點移到新頁面的標題；初次載入不移動焦點
  useEffect(() => {
    if (!pendingFocus.current) return
    pendingFocus.current = false
    const id = requestAnimationFrame(() => document.getElementById(PAGE_TITLE_ID)?.focus())
    return () => cancelAnimationFrame(id)
  }, [route])

  const navigation = useMemo<Navigation>(
    () => ({ route, wide, menuOpen, navigate, openMenu }),
    [route, wide, menuOpen, navigate, openMenu],
  )

  const content: ReactNode = (
    <div className="mx-auto grid min-h-dvh w-full max-w-[900px] content-start gap-2 p-3 short:gap-1 short:p-[0.4rem]">
      <div className="empty:hidden">
        <UpdateNotice state={updateState} />
      </div>
      {storageStatus === 'corrupt' && <p className={noticeClass}>{t('storage.corrupt')}</p>}
      {storageStatus === 'unavailable' && <p className={noticeClass}>{t('storage.unavailable')}</p>}

      {route === 'tuner' && <TunerPage settings={settings} tunerDeps={tunerDeps} />}
      {route === 'settings' && <SettingsPage settings={settings} update={update} />}
      {route === 'metronome' && <ComingSoonPage titleKey="nav.metronome" />}
      {route === 'scales' && <ComingSoonPage titleKey="nav.scales" />}
      {route === 'chords' && <ComingSoonPage titleKey="nav.chords" />}
    </div>
  )

  return (
    <NavigationContext.Provider value={navigation}>
      {/* 頁面的位置固定在同一棵樹裡，跨越斷點（例如平板旋轉）時頁面不會重新掛載、聆聽不中斷 */}
      <SidebarProvider
        open={!settings.navCollapsed}
        onOpenChange={(open) => update((current) => ({ ...current, navCollapsed: !open }))}
      >
        {wide && <AppSidebar current={route} onSelect={navigate} />}
        <SidebarInset>{content}</SidebarInset>
      </SidebarProvider>
      <MenuDialog
        open={menuOpen && !wide}
        onOpenChange={setMenuOpen}
        current={route}
        onSelect={navigate}
        returnFocus={() => openerRef.current?.focus()}
      />
    </NavigationContext.Provider>
  )
}

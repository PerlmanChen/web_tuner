import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../data/i18n/context'
import type { UpdateApi } from '../pwa/updates'
import { useServiceWorkerUpdate } from '../pwa/updates'
import { MenuDialog } from './nav/MenuDialog'
import { type Navigation, NavigationContext } from './nav/navigation'
import { DEFAULT_ROUTE, PAGE_TITLE_ID, type Route } from './nav/routes'
import { noticeClass } from './notice'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { SettingsPage } from './pages/SettingsPage'
import { TunerPage } from './pages/TunerPage'
import { UpdateNotice } from './UpdateNotice'
import type { SettingsApi } from './useSettings'
import type { TunerDeps } from './useTuner'

type Props = { settingsApi: SettingsApi; tunerDeps?: TunerDeps; updateApi?: UpdateApi }

/**
 * 目前功能只放在記憶體（design 決策 2），重新載入一律回到調音頁面。
 * 只掛載目前的頁面（決策 5）。
 */
export function AppShell({ settingsApi, tunerDeps, updateApi }: Props) {
  const { t } = useI18n()
  const { settings, storageStatus, update } = settingsApi
  const [route, setRoute] = useState<Route>(DEFAULT_ROUTE)
  const [menuOpen, setMenuOpen] = useState(false)
  const updateState = useServiceWorkerUpdate(updateApi)
  const pendingFocus = useRef(false)
  const openerRef = useRef<HTMLElement | null>(null)

  const navigate = useCallback((next: Route) => {
    pendingFocus.current = true
    setMenuOpen(false)
    setRoute(next)
  }, [])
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
    () => ({ route, menuOpen, navigate, openMenu }),
    [route, menuOpen, navigate, openMenu],
  )

  return (
    <NavigationContext.Provider value={navigation}>
      <div className="mx-auto grid min-h-dvh max-w-[900px] content-start gap-2 p-3 short:gap-1 short:p-[0.4rem]">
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

      <MenuDialog
        open={menuOpen}
        onOpenChange={setMenuOpen}
        current={route}
        onSelect={navigate}
        returnFocus={() => openerRef.current?.focus()}
      />
    </NavigationContext.Provider>
  )
}

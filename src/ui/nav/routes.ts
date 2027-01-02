import type { LucideIcon } from 'lucide-react'
import { AudioWaveform, ListMusic, Music, Settings, Timer } from 'lucide-react'
import type { MessageKey } from '../../data/i18n/catalogs'

export type Route = 'tuner' | 'metronome' | 'scales' | 'chords' | 'settings'

export type NavItem = { route: Route; labelKey: MessageKey; Icon: LucideIcon }

/** 選單項目與順序；節拍器、音階、和弦目前只有「即將推出」頁面。 */
export const NAV_ITEMS: readonly NavItem[] = [
  { route: 'tuner', labelKey: 'nav.tuner', Icon: AudioWaveform },
  { route: 'metronome', labelKey: 'nav.metronome', Icon: Timer },
  { route: 'scales', labelKey: 'nav.scales', Icon: Music },
  { route: 'chords', labelKey: 'nav.chords', Icon: ListMusic },
  { route: 'settings', labelKey: 'nav.settings', Icon: Settings },
]

export const DEFAULT_ROUTE: Route = 'tuner'

/** 每個頁面標題的 id；換頁後焦點移到這裡，讓螢幕閱讀器讀出目前頁面。 */
export const PAGE_TITLE_ID = 'page-title'

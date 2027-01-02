import { useI18n } from '../../data/i18n/context'
import { findInstrument } from '../../data/instruments'
import type { Settings } from '../../data/storage'
import { InstrumentPicker } from '../InstrumentPicker'
import { LanguageSwitch } from '../LanguageSwitch'
import { RefPitchControl } from '../RefPitchControl'
import type { SettingsApi } from '../useSettings'
import { PageHeader } from './PageHeader'

type Props = { settings: Settings; update: SettingsApi['update'] }

/** 設定頁面：樂器、參考音高與語言。 */
export function SettingsPage({ settings, update }: Props) {
  const { t } = useI18n()
  return (
    <>
      <PageHeader title={t('nav.settings')} />
      <div className="grid max-w-xl content-start gap-5">
        <InstrumentPicker
          instrumentId={settings.instrumentId}
          onChange={(instrumentId) => {
            if (findInstrument(instrumentId)) update((current) => ({ ...current, instrumentId }))
          }}
        />
        <RefPitchControl refA4={settings.refA4} onChange={(refA4) => update((current) => ({ ...current, refA4 }))} />
        <div className="justify-self-start">
          <LanguageSwitch />
        </div>
      </div>
    </>
  )
}

import { useCallback, useState } from 'react'
import { I18nProvider } from './data/i18n/I18nProvider'
import { createSettingsStore, type Lang, type SettingsStore } from './data/storage'
import { TunerScreen } from './ui/TunerScreen'
import { useSettings } from './ui/useSettings'
import type { UpdateApi } from './pwa/updates'
import type { ToneDeps } from './ui/useTone'
import type { TunerDeps } from './ui/useTuner'

type Props = {
  store?: SettingsStore
  languages?: readonly string[]
  tunerDeps?: TunerDeps
  toneDeps?: ToneDeps
  updateApi?: UpdateApi
}

export function App({ store: injected, languages, tunerDeps, toneDeps, updateApi }: Props) {
  const [store] = useState(() => injected ?? createSettingsStore())
  const api = useSettings(store)
  const { update } = api
  const onLangChange = useCallback((lang: Lang) => update((s) => ({ ...s, lang })), [update])

  return (
    <I18nProvider initialLang={api.settings.lang} onLangChange={onLangChange} languages={languages}>
      <TunerScreen settingsApi={api} tunerDeps={tunerDeps} toneDeps={toneDeps} updateApi={updateApi} />
    </I18nProvider>
  )
}

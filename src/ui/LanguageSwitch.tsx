import { useId } from 'react'
import { useI18n } from '../data/i18n/context'
import type { Lang } from '../data/storage'
import { SUPPORTED_LANGS } from '../data/i18n/translate'

const LABEL_KEYS = { en: 'language.en', 'zh-Hant': 'language.zh-Hant' } as const

export function LanguageSwitch() {
  const { t, lang, setLang } = useI18n()
  const id = useId()

  return (
    <div className="field language-switch">
      <label htmlFor={id}>{t('language.label')}</label>
      <select id={id} value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
        {SUPPORTED_LANGS.map((value) => (
          <option key={value} value={value}>
            {t(LABEL_KEYS[value])}
          </option>
        ))}
      </select>
    </div>
  )
}

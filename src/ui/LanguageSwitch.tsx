import { useId } from 'react'
import { useI18n } from '../data/i18n/context'
import type { Lang } from '../data/storage'
import { SUPPORTED_LANGS } from '../data/i18n/translate'
import { cn } from '@/lib/utils'
import { labelClass, selectClass } from './field'

const LABEL_KEYS = { en: 'language.en', 'zh-Hant': 'language.zh-Hant' } as const

export function LanguageSwitch() {
  const { t, lang, setLang } = useI18n()
  const id = useId()

  return (
    <div className="grid min-w-0 grid-cols-[auto_auto] items-center gap-[0.4rem]">
      <label htmlFor={id} className={labelClass}>
        {t('language.label')}
      </label>
      <select
        id={id}
        className={cn(selectClass, 'w-auto px-2')}
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
      >
        {SUPPORTED_LANGS.map((value) => (
          <option key={value} value={value}>
            {t(LABEL_KEYS[value])}
          </option>
        ))}
      </select>
    </div>
  )
}

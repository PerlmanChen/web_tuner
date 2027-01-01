import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import type { Lang } from '../storage'
import { I18nContext, type I18nValue } from './context'
import { browserLanguages, detectLanguage, translate } from './translate'

type Props = {
  /** Saved choice; null means detect from the browser. */
  initialLang: Lang | null
  /** Called when the user switches language, so the choice can be persisted. */
  onLangChange?: (lang: Lang) => void
  languages?: readonly string[]
  children: ReactNode
}

export function I18nProvider({ initialLang, onLangChange, languages, children }: Props) {
  const [lang, setLangState] = useState<Lang>(() => initialLang ?? detectLanguage(languages ?? browserLanguages()))

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback(
    (next: Lang) => {
      setLangState(next)
      onLangChange?.(next)
    },
    [onLangChange],
  )

  const value = useMemo<I18nValue>(
    () => ({ lang, setLang, t: (key, params) => translate(lang, key, params) }),
    [lang, setLang],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

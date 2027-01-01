import { act, render, renderHook, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createSettingsStore, defaultSettings } from '../storage'
import type { Catalog } from './catalogs'
import { useI18n } from './context'
import { I18nProvider } from './I18nProvider'
import { browserLanguages, detectLanguage, matchLanguage, translate } from './translate'

describe('translate', () => {
  it('returns the active language text', () => {
    expect(translate('en', 'app.title')).toBe('Tuner')
    expect(translate('zh-Hant', 'app.title')).toBe('調音器')
  })

  it('falls back to English when a Traditional Chinese key is missing', () => {
    const catalogs: Record<'en' | 'zh-Hant', Catalog> = { en: { 'app.title': 'Tuner' }, 'zh-Hant': {} }
    expect(translate('zh-Hant', 'app.title', undefined, catalogs)).toBe('Tuner')
  })

  it('falls back to the key when both catalogs miss it', () => {
    expect(translate('zh-Hant', 'app.title', undefined, { en: {}, 'zh-Hant': {} })).toBe('app.title')
  })

  it('interpolates parameters and leaves unknown placeholders', () => {
    const catalogs: Record<'en' | 'zh-Hant', Catalog> = { en: { 'app.title': '{note} at {hz} Hz {x}' }, 'zh-Hant': {} }
    expect(translate('en', 'app.title', { note: 'A4', hz: 440 }, catalogs)).toBe('A4 at 440 Hz {x}')
  })
})

describe('detectLanguage', () => {
  it.each([
    [['fr-FR'], 'en'],
    [['de', 'ja'], 'en'],
    [[], 'en'],
    [['zh-TW'], 'zh-Hant'],
    [['zh-HK'], 'zh-Hant'],
    [['zh-Hant'], 'zh-Hant'],
    [['zh-Hant-TW'], 'zh-Hant'],
    [['zh_TW'], 'zh-Hant'],
    [['zh-CN'], 'en'],
    [['zh-Hans'], 'en'],
    [['zh'], 'en'],
    [['ja', 'zh-TW', 'en'], 'zh-Hant'],
    [['en-GB', 'zh-TW'], 'en'],
    [['zh-CN', 'zh-TW'], 'en'],
  ])('%j -> %s', (languages, expected) => {
    expect(detectLanguage(languages)).toBe(expected)
  })

  it('classifies single tags', () => {
    expect(matchLanguage('en-US')).toBe('en')
    expect(matchLanguage('zh-MO')).toBe('zh-Hant')
    expect(matchLanguage('zh-SG')).toBe('unsupported')
    expect(matchLanguage('ko')).toBeNull()
  })
})

describe('browserLanguages', () => {
  it('prefers navigator.languages, then navigator.language', () => {
    expect(browserLanguages({ languages: ['zh-TW', 'en'], language: 'x' })).toEqual(['zh-TW', 'en'])
    expect(browserLanguages({ languages: [], language: 'fr' })).toEqual(['fr'])
    expect(browserLanguages({ languages: [], language: '' })).toEqual([])
    expect(browserLanguages(null)).toEqual([])
  })
})

function Probe() {
  const { t, lang, setLang } = useI18n()
  return (
    <>
      <h1>{t('app.title')}</h1>
      <span data-testid="lang">{lang}</span>
      <button onClick={() => setLang('zh-Hant')}>zh</button>
    </>
  )
}

describe('I18nProvider', () => {
  afterEach(() => {
    document.documentElement.lang = ''
    localStorage.clear()
  })

  it('shows English by default for unsupported browser languages', () => {
    render(
      <I18nProvider initialLang={null} languages={['fr']}>
        <Probe />
      </I18nProvider>,
    )
    expect(screen.getByRole('heading')).toHaveTextContent('Tuner')
    expect(document.documentElement.lang).toBe('en')
  })

  it('shows Traditional Chinese on first visit with a zh-TW browser', () => {
    render(
      <I18nProvider initialLang={null} languages={['zh-TW']}>
        <Probe />
      </I18nProvider>,
    )
    expect(screen.getByRole('heading')).toHaveTextContent('調音器')
    expect(document.documentElement.lang).toBe('zh-Hant')
  })

  it('prefers the saved choice over the browser language', () => {
    render(
      <I18nProvider initialLang="en" languages={['zh-TW']}>
        <Probe />
      </I18nProvider>,
    )
    expect(screen.getByTestId('lang')).toHaveTextContent('en')
  })

  it('switches immediately, updates <html lang> and persists across reload', () => {
    const store = createSettingsStore()
    const save = (lang: 'en' | 'zh-Hant') => store.save({ ...store.load(), lang })
    const { unmount } = render(
      <I18nProvider initialLang={store.load().lang} languages={['en']} onLangChange={save}>
        <Probe />
      </I18nProvider>,
    )
    act(() => screen.getByRole('button').click())
    expect(screen.getByRole('heading')).toHaveTextContent('調音器')
    expect(document.documentElement.lang).toBe('zh-Hant')
    unmount()

    const reloaded = createSettingsStore()
    expect(reloaded.load()).toEqual({ ...defaultSettings(), lang: 'zh-Hant' })
    render(
      <I18nProvider initialLang={reloaded.load().lang} languages={['en']}>
        <Probe />
      </I18nProvider>,
    )
    expect(screen.getByRole('heading')).toHaveTextContent('調音器')
  })

  it('detects from navigator when no languages are passed', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['zh-HK'])
    const wrapper = ({ children }: { children: ReactNode }) => <I18nProvider initialLang={null}>{children}</I18nProvider>
    expect(renderHook(() => useI18n(), { wrapper }).result.current.lang).toBe('zh-Hant')
    vi.restoreAllMocks()
  })

  it('throws when used outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => renderHook(() => useI18n())).toThrow('useI18n must be used inside I18nProvider')
    vi.restoreAllMocks()
  })
})

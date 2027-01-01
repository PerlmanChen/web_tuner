import type { Lang } from '../storage'
import { type Catalog, CATALOGS, type MessageKey } from './catalogs'

export const DEFAULT_LANG: Lang = 'en'
export const SUPPORTED_LANGS: readonly Lang[] = ['en', 'zh-Hant']

export type Params = Record<string, string | number>

/** Looks up `key` in the active catalog, falling back to English, then to the key itself. */
export function translate(
  lang: Lang,
  key: MessageKey,
  params?: Params,
  catalogs: Record<Lang, Catalog> = CATALOGS,
): string {
  const template = catalogs[lang][key] ?? catalogs.en[key] ?? key
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : match,
  )
}

const TRADITIONAL_REGIONS = new Set(['tw', 'hk', 'mo'])

/** Maps a BCP 47 tag to a supported language, or null if unsupported (e.g. zh-CN). */
export function matchLanguage(tag: string): Lang | 'unsupported' | null {
  const parts = tag.toLowerCase().split(/[-_]/)
  if (parts[0] === 'en') return 'en'
  if (parts[0] !== 'zh') return null
  if (parts.includes('hant') || parts.some((p) => TRADITIONAL_REGIONS.has(p))) return 'zh-Hant'
  return 'unsupported'
}

/**
 * First browser language we support wins. Simplified or unspecified Chinese maps to English
 * (we only ship Traditional Chinese); anything else falls back to English.
 */
export function detectLanguage(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const match = matchLanguage(tag)
    if (match === 'unsupported') return DEFAULT_LANG
    if (match) return match
  }
  return DEFAULT_LANG
}

export function browserLanguages(
  nav: Pick<Navigator, 'languages' | 'language'> | null = globalThis.navigator ?? null,
): string[] {
  if (!nav) return []
  if (nav.languages?.length) return [...nav.languages]
  return nav.language ? [nav.language] : []
}

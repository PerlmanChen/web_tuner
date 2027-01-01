import type { Lang } from '../storage'

export const en = {
  'app.title': 'Tuner',
  'language.label': 'Language',
  'language.en': 'English',
  'language.zh-Hant': '繁體中文',
} as const

export type MessageKey = keyof typeof en
export type Catalog = Partial<Record<MessageKey, string>>

export const zhHant: Catalog = {
  'app.title': '調音器',
  'language.label': '語言',
  'language.en': 'English',
  'language.zh-Hant': '繁體中文',
}

export const CATALOGS: Record<Lang, Catalog> = { en, 'zh-Hant': zhHant }

import { DEFAULT_REF_A4 } from '../dsp/note'
import { DEFAULT_INSTRUMENT_ID, findInstrument, tuningId } from './instruments'

export const STORAGE_KEY = 'tuner:v1'
export const SCHEMA_VERSION = 1
export const MIN_REF_A4 = 415
export const MAX_REF_A4 = 466

export type Lang = 'en' | 'zh-Hant'

export type Settings = {
  instrumentId: string
  refA4: number
  /** null means "not chosen yet": detect from the browser. */
  lang: Lang | null
  /** 桌機 side menu 是否收合成只剩圖示。 */
  navCollapsed: boolean
}

/**
 * Stored shape, unchanged from schema version 1 so app versions whose service worker has
 * not updated yet keep reading the data instead of treating it as corrupt. `customTunings`
 * is always written empty, and `selection.tuningId` always names the standard tuning;
 * custom and alternate tunings found in old data are ignored.
 */
type StoredData = {
  version: number
  customTunings: []
  selection: { instrumentId: string; tuningId: string }
  refA4: number
  lang: Lang | null
  /** 舊版資料沒有這個欄位，讀取時視為 false。 */
  navCollapsed: boolean
}

export type LoadStatus = 'empty' | 'ok' | 'corrupt' | 'unavailable'

export function defaultSettings(): Settings {
  return { instrumentId: DEFAULT_INSTRUMENT_ID, refA4: DEFAULT_REF_A4, lang: null, navCollapsed: false }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

export function isValidRefA4(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= MIN_REF_A4 && v <= MAX_REF_A4
}

/** Returns valid settings, or null when the data does not match schema version 1. */
export function parseStored(raw: string): Settings | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isObject(data) || data.version !== SCHEMA_VERSION) return null
  const { selection, refA4, lang, navCollapsed } = data
  if (!isValidRefA4(refA4)) return null
  if (lang !== null && lang !== 'en' && lang !== 'zh-Hant') return null
  if (!isObject(selection) || typeof selection.instrumentId !== 'string') return null

  return {
    instrumentId: resolveInstrumentId(selection.instrumentId),
    refA4,
    lang,
    // 不是 boolean（包括舊版資料沒有這個欄位）時視為展開，不把整份資料當成損毀
    navCollapsed: navCollapsed === true,
  }
}

/** Falls back to the default instrument when the stored one is unknown. */
export function resolveInstrumentId(instrumentId: string): string {
  return findInstrument(instrumentId) ? instrumentId : DEFAULT_INSTRUMENT_ID
}

export type SettingsStore = {
  readonly status: LoadStatus
  load(): Settings
  /** Only call on explicit user changes, so unreadable data is not overwritten on load. */
  save(settings: Settings): void
}

function getLocalStorage(): Storage | null {
  try {
    const storage = globalThis.localStorage
    const probe = `${STORAGE_KEY}:probe`
    storage.setItem(probe, '1')
    storage.removeItem(probe)
    return storage
  } catch {
    return null
  }
}

/** localStorage-backed store; falls back to in-memory state when storage is unavailable or throws. */
export function createSettingsStore(storage: Storage | null = getLocalStorage()): SettingsStore {
  let memory: Settings | null = null
  let backing = storage
  let status: LoadStatus = backing ? 'empty' : 'unavailable'

  return {
    get status() {
      return status
    },
    load() {
      if (!backing) return memory ?? defaultSettings()
      let raw: string | null
      try {
        raw = backing.getItem(STORAGE_KEY)
      } catch {
        backing = null
        status = 'unavailable'
        return memory ?? defaultSettings()
      }
      if (raw === null) {
        status = 'empty'
        return defaultSettings()
      }
      const parsed = parseStored(raw)
      status = parsed ? 'ok' : 'corrupt'
      return parsed ?? defaultSettings()
    },
    save(settings) {
      memory = settings
      if (!backing) return
      const { instrumentId, refA4, lang, navCollapsed } = settings
      const data: StoredData = {
        version: SCHEMA_VERSION,
        customTunings: [],
        selection: { instrumentId, tuningId: tuningId(instrumentId) },
        refA4,
        lang,
        navCollapsed,
      }
      try {
        backing.setItem(STORAGE_KEY, JSON.stringify(data))
        status = 'ok'
      } catch {
        backing = null
        status = 'unavailable'
      }
    },
  }
}

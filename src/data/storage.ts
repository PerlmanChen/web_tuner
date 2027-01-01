import { DEFAULT_REF_A4 } from '../dsp/note'
import {
  type CustomTuning,
  DEFAULT_INSTRUMENT_ID,
  findInstrument,
  isPitchInRange,
  standardTuning,
} from './instruments'

export const STORAGE_KEY = 'tuner:v1'
export const SCHEMA_VERSION = 1
export const MIN_REF_A4 = 415
export const MAX_REF_A4 = 466

export type Lang = 'en' | 'zh-Hant'

export type Selection = { instrumentId: string; tuningId: string }

export type Settings = {
  customTunings: CustomTuning[]
  selection: Selection
  refA4: number
  /** null means "not chosen yet": detect from the browser. */
  lang: Lang | null
}

type StoredData = Settings & { version: number }

export type LoadStatus = 'empty' | 'ok' | 'corrupt' | 'unavailable'

export function defaultSettings(): Settings {
  const instrument = findInstrument(DEFAULT_INSTRUMENT_ID)!
  return {
    customTunings: [],
    selection: { instrumentId: instrument.id, tuningId: standardTuning(instrument).id },
    refA4: DEFAULT_REF_A4,
    lang: null,
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

export function isValidRefA4(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= MIN_REF_A4 && v <= MAX_REF_A4
}

function isCustomTuning(v: unknown): v is CustomTuning {
  if (!isObject(v)) return false
  const { id, name, instrumentId, strings, builtIn } = v
  if (typeof id !== 'string' || typeof name !== 'string' || name.trim() === '') return false
  if (builtIn !== false || typeof instrumentId !== 'string') return false
  const instrument = findInstrument(instrumentId)
  if (!instrument || !Array.isArray(strings)) return false
  if (strings.length !== standardTuning(instrument).strings.length) return false
  return strings.every((m) => typeof m === 'number' && isPitchInRange(m, DEFAULT_REF_A4))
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
  const { customTunings, selection, refA4, lang } = data
  if (!Array.isArray(customTunings) || !customTunings.every(isCustomTuning)) return null
  if (new Set(customTunings.map((t) => t.id)).size !== customTunings.length) return null
  if (!isValidRefA4(refA4)) return null
  if (lang !== null && lang !== 'en' && lang !== 'zh-Hant') return null
  if (!isObject(selection) || typeof selection.instrumentId !== 'string' || typeof selection.tuningId !== 'string') {
    return null
  }

  const settings: Settings = {
    customTunings: customTunings.map((t) => ({ ...t, strings: [...t.strings] })),
    selection: { instrumentId: selection.instrumentId, tuningId: selection.tuningId },
    refA4,
    lang,
  }
  return { ...settings, selection: resolveSelection(settings) }
}

/** Falls back to the instrument's (or default instrument's) standard tuning when the selection is stale. */
export function resolveSelection(settings: Settings): Selection {
  const { instrumentId, tuningId } = settings.selection
  const instrument = findInstrument(instrumentId)
  if (!instrument) return defaultSettings().selection
  const exists =
    instrument.tunings.some((t) => t.id === tuningId) ||
    settings.customTunings.some((t) => t.id === tuningId && t.instrumentId === instrumentId)
  return exists ? { instrumentId, tuningId } : { instrumentId, tuningId: standardTuning(instrument).id }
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
      const data: StoredData = { version: SCHEMA_VERSION, ...settings }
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

import { isPitchInRange, type CustomTuning } from './instruments'
import {
  createSettingsStore,
  defaultSettings,
  parseStored,
  resolveSelection,
  SCHEMA_VERSION,
  type Settings,
  STORAGE_KEY,
} from './storage'

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  }
}

function throwingStorage(): Storage {
  const fail = () => {
    throw new Error('SecurityError')
  }
  return { length: 0, clear: fail, getItem: fail, key: fail, removeItem: fail, setItem: fail }
}

const custom: CustomTuning = {
  id: 'custom-1',
  name: 'Low C',
  instrumentId: 'guitar',
  strings: [36, 45, 50, 55, 59, 64],
  builtIn: false,
}

const stored = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ version: SCHEMA_VERSION, ...defaultSettings(), ...overrides })

describe('defaultSettings', () => {
  it('defaults to Guitar Standard, A4 = 440 Hz and no language choice', () => {
    expect(defaultSettings()).toEqual({
      customTunings: [],
      selection: { instrumentId: 'guitar', tuningId: 'guitar.standard' },
      refA4: 440,
      lang: null,
    })
  })
})

describe('createSettingsStore', () => {
  it('restores the selected instrument and tuning after reload', () => {
    const storage = memoryStorage()
    const settings: Settings = {
      ...defaultSettings(),
      selection: { instrumentId: 'guitar', tuningId: 'guitar.dropD' },
    }
    createSettingsStore(storage).save(settings)

    const reloaded = createSettingsStore(storage)
    expect(reloaded.load().selection).toEqual({ instrumentId: 'guitar', tuningId: 'guitar.dropD' })
    expect(reloaded.status).toBe('ok')
  })

  it('round-trips custom tunings, reference pitch and language', () => {
    const storage = memoryStorage()
    const settings: Settings = {
      customTunings: [custom],
      selection: { instrumentId: 'guitar', tuningId: custom.id },
      refA4: 432,
      lang: 'zh-Hant',
    }
    createSettingsStore(storage).save(settings)
    expect(createSettingsStore(storage).load()).toEqual(settings)
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).version).toBe(SCHEMA_VERSION)
  })

  it('returns defaults with status "empty" when nothing is stored', () => {
    const store = createSettingsStore(memoryStorage())
    expect(store.load()).toEqual(defaultSettings())
    expect(store.status).toBe('empty')
  })

  it.each([
    ['unparseable JSON', '{not json'],
    ['unknown schema version', stored({ version: 99 })],
  ])('falls back to defaults for %s and does not overwrite it on load', (_, raw) => {
    const storage = memoryStorage({ [STORAGE_KEY]: raw })
    const store = createSettingsStore(storage)
    expect(store.load()).toEqual(defaultSettings())
    expect(store.status).toBe('corrupt')
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)

    store.save(defaultSettings())
    expect(storage.getItem(STORAGE_KEY)).not.toBe(raw)
  })

  it('works in memory when localStorage throws', () => {
    const store = createSettingsStore(throwingStorage())
    expect(store.load()).toEqual(defaultSettings())
    expect(store.status).toBe('unavailable')
    const settings = { ...defaultSettings(), refA4: 442 }
    store.save(settings)
    expect(store.load()).toEqual(settings)
  })

  it('works in memory when no storage is available', () => {
    const store = createSettingsStore(null)
    expect(store.status).toBe('unavailable')
    store.save({ ...defaultSettings(), refA4: 441 })
    expect(store.load().refA4).toBe(441)
  })

  it('switches to memory when a write fails', () => {
    const storage = memoryStorage()
    storage.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    const store = createSettingsStore(storage)
    store.save({ ...defaultSettings(), refA4: 443 })
    expect(store.status).toBe('unavailable')
    expect(store.load().refA4).toBe(443)
  })

  it('uses the real localStorage by default', () => {
    localStorage.clear()
    createSettingsStore().save({ ...defaultSettings(), refA4: 444 })
    expect(createSettingsStore().load().refA4).toBe(444)
    localStorage.clear()
  })
})

describe('parseStored', () => {
  it.each([
    ['non-object', '42'],
    ['missing custom tunings', stored({ customTunings: 'x' })],
    ['reference pitch out of range', stored({ refA4: 400 })],
    ['non-integer reference pitch', stored({ refA4: 440.5 })],
    ['unknown language', stored({ lang: 'fr' })],
    ['invalid selection', stored({ selection: null })],
    ['custom tuning for unknown instrument', stored({ customTunings: [{ ...custom, instrumentId: 'bass' }] })],
    ['custom tuning with wrong string count', stored({ customTunings: [{ ...custom, strings: [40, 45] }] })],
    ['custom tuning with empty name', stored({ customTunings: [{ ...custom, name: ' ' }] })],
    ['custom tuning flagged built-in', stored({ customTunings: [{ ...custom, builtIn: true }] })],
    ['custom tuning out of pitch range', stored({ customTunings: [{ ...custom, strings: [0, 45, 50, 55, 59, 64] }] })],
    ['non-object custom tuning', stored({ customTunings: [null] })],
    ['duplicate custom ids', stored({ customTunings: [custom, custom] })],
  ])('rejects %s', (_, raw) => {
    expect(parseStored(raw)).toBeNull()
  })
})

describe('resolveSelection', () => {
  it('falls back to the standard tuning when the tuning no longer exists', () => {
    const settings = { ...defaultSettings(), selection: { instrumentId: 'violin', tuningId: 'gone' } }
    expect(resolveSelection(settings)).toEqual({ instrumentId: 'violin', tuningId: 'violin.standard' })
  })

  it('falls back to the default instrument when the instrument is unknown', () => {
    const settings = { ...defaultSettings(), selection: { instrumentId: 'bass', tuningId: 'x' } }
    expect(resolveSelection(settings)).toEqual(defaultSettings().selection)
  })

  it('does not select a custom tuning that belongs to another instrument', () => {
    const settings = { ...defaultSettings(), customTunings: [custom], selection: { instrumentId: 'cello', tuningId: custom.id } }
    expect(resolveSelection(settings).tuningId).toBe('cello.standard')
  })
})

describe('isPitchInRange', () => {
  it('accepts 16 Hz to 4200 Hz and rejects values outside', () => {
    expect(isPitchInRange(36, 440)).toBe(true) // C2
    expect(isPitchInRange(12, 440)).toBe(true) // C0, about 16.35 Hz
    expect(isPitchInRange(11, 440)).toBe(false) // B-1, about 15.4 Hz
    expect(isPitchInRange(108, 440)).toBe(true) // C8, about 4186 Hz
    expect(isPitchInRange(109, 440)).toBe(false) // about 4435 Hz
    expect(isPitchInRange(40.5, 440)).toBe(false)
  })
})

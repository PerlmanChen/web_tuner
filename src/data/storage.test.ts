import { detectionSettings } from '../audio/detectionRange'
import { findInstrument } from './instruments'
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

const custom = {
  id: 'custom-1',
  name: 'Low C',
  instrumentId: 'guitar',
  strings: [36, 45, 50, 55, 59, 64],
  builtIn: false,
}

/** 舊版（drawer-menu 之前）寫入的資料，含自訂調弦欄位。 */
const legacy = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ version: SCHEMA_VERSION, customTunings: [], ...defaultSettings(), ...overrides })

const stored = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ version: SCHEMA_VERSION, ...defaultSettings(), ...overrides })

describe('defaultSettings', () => {
  it('預設為 Guitar Standard、A4 = 440 Hz 且未選語言', () => {
    expect(defaultSettings()).toEqual({
      selection: { instrumentId: 'guitar', tuningId: 'guitar.standard' },
      refA4: 440,
      lang: null,
    })
  })
})

describe('createSettingsStore', () => {
  it('重新載入後還原選取的樂器與調弦', () => {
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

  it('參考音高與語言可來回存取，寫入時保留空的 customTunings 供舊版讀取', () => {
    const storage = memoryStorage()
    const settings: Settings = {
      selection: { instrumentId: 'cello', tuningId: 'cello.standard' },
      refA4: 432,
      lang: 'zh-Hant',
    }
    createSettingsStore(storage).save(settings)
    expect(createSettingsStore(storage).load()).toEqual(settings)
    const raw = JSON.parse(storage.getItem(STORAGE_KEY)!)
    expect(raw.version).toBe(SCHEMA_VERSION)
    expect(raw.customTunings).toEqual([])
  })

  it('舊版資料的自訂調弦被忽略，選取中的自訂調弦退回標準調弦', () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: legacy({
        customTunings: [custom],
        selection: { instrumentId: 'guitar', tuningId: custom.id },
        refA4: 432,
        lang: 'zh-Hant',
      }),
    })
    const store = createSettingsStore(storage)
    expect(store.load()).toEqual({
      selection: { instrumentId: 'guitar', tuningId: 'guitar.standard' },
      refA4: 432,
      lang: 'zh-Hant',
    })
    expect(store.status).toBe('ok')
  })

  it('舊版資料選取 Cello 低音自訂調弦時，偵測範圍依 Cello 標準調弦計算', () => {
    const lowCello = { ...custom, id: 'low-cello', instrumentId: 'cello', strings: [33, 43, 50, 57] } // A1 G2 D3 A3
    const settings = createSettingsStore(
      memoryStorage({ [STORAGE_KEY]: legacy({ customTunings: [lowCello], selection: { instrumentId: 'cello', tuningId: 'low-cello' } }) }),
    ).load()
    expect(settings.selection).toEqual({ instrumentId: 'cello', tuningId: 'cello.standard' })
    const tuning = findInstrument('cello')!.tunings.find((t) => t.id === settings.selection.tuningId)!
    expect(detectionSettings(tuning, settings.refA4, 48000).range.minHz).toBeCloseTo(55.0, 1)
  })

  it('舊版資料的自訂調弦格式錯誤也不影響其他設定', () => {
    const settings = createSettingsStore(memoryStorage({ [STORAGE_KEY]: legacy({ customTunings: 'x', refA4: 441 }) })).load()
    expect(settings.refA4).toBe(441)
  })

  it('沒有資料時回傳預設值且狀態為 empty', () => {
    const store = createSettingsStore(memoryStorage())
    expect(store.load()).toEqual(defaultSettings())
    expect(store.status).toBe('empty')
  })

  it.each([
    ['無法解析的 JSON', '{not json'],
    ['未知的 schema 版本', stored({ version: 99 })],
  ])('%s 時退回預設值且載入時不覆寫', (_, raw) => {
    const storage = memoryStorage({ [STORAGE_KEY]: raw })
    const store = createSettingsStore(storage)
    expect(store.load()).toEqual(defaultSettings())
    expect(store.status).toBe('corrupt')
    expect(storage.getItem(STORAGE_KEY)).toBe(raw)

    store.save(defaultSettings())
    expect(storage.getItem(STORAGE_KEY)).not.toBe(raw)
  })

  it('localStorage 丟例外時改用記憶體', () => {
    const store = createSettingsStore(throwingStorage())
    expect(store.load()).toEqual(defaultSettings())
    expect(store.status).toBe('unavailable')
    const settings = { ...defaultSettings(), refA4: 442 }
    store.save(settings)
    expect(store.load()).toEqual(settings)
  })

  it('沒有可用 storage 時改用記憶體', () => {
    const store = createSettingsStore(null)
    expect(store.status).toBe('unavailable')
    store.save({ ...defaultSettings(), refA4: 441 })
    expect(store.load().refA4).toBe(441)
  })

  it('寫入失敗時改用記憶體', () => {
    const storage = memoryStorage()
    storage.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    const store = createSettingsStore(storage)
    store.save({ ...defaultSettings(), refA4: 443 })
    expect(store.status).toBe('unavailable')
    expect(store.load().refA4).toBe(443)
  })

  it('預設使用真正的 localStorage', () => {
    localStorage.clear()
    createSettingsStore().save({ ...defaultSettings(), refA4: 444 })
    expect(createSettingsStore().load().refA4).toBe(444)
    localStorage.clear()
  })
})

describe('parseStored', () => {
  it.each([
    ['非物件', '42'],
    ['參考音高超出範圍', stored({ refA4: 400 })],
    ['參考音高非整數', stored({ refA4: 440.5 })],
    ['未知語言', stored({ lang: 'fr' })],
    ['selection 無效', stored({ selection: null })],
  ])('拒絕 %s', (_, raw) => {
    expect(parseStored(raw)).toBeNull()
  })
})

describe('resolveSelection', () => {
  it('調弦不存在時退回標準調弦', () => {
    const settings = { ...defaultSettings(), selection: { instrumentId: 'violin', tuningId: 'gone' } }
    expect(resolveSelection(settings)).toEqual({ instrumentId: 'violin', tuningId: 'violin.standard' })
  })

  it('樂器未知時退回預設樂器', () => {
    const settings = { ...defaultSettings(), selection: { instrumentId: 'bass', tuningId: 'x' } }
    expect(resolveSelection(settings)).toEqual(defaultSettings().selection)
  })

})

import { detectionSettings } from '../audio/detectionRange'
import { findInstrument, standardTuning } from './instruments'
import {
  createSettingsStore,
  defaultSettings,
  parseStored,
  resolveInstrumentId,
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

/** schema version 1 的儲存格式，與 drawer-menu 之前的版本相同。 */
const stored = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    version: SCHEMA_VERSION,
    customTunings: [],
    selection: { instrumentId: 'guitar', tuningId: 'guitar.standard' },
    refA4: 440,
    lang: null,
    ...overrides,
  })

describe('defaultSettings', () => {
  it('預設為 Violin、A4 = 440 Hz 且未選語言', () => {
    expect(defaultSettings()).toEqual({ instrumentId: 'violin', refA4: 440, lang: null, navCollapsed: false })
  })
})

describe('createSettingsStore', () => {
  it('重新載入後還原選取的樂器', () => {
    const storage = memoryStorage()
    createSettingsStore(storage).save({ ...defaultSettings(), instrumentId: 'cello' })

    const reloaded = createSettingsStore(storage)
    expect(reloaded.load().instrumentId).toBe('cello')
    expect(reloaded.status).toBe('ok')
  })

  it('寫入時維持舊版可讀的格式：空的 customTunings 與標準調弦 selection', () => {
    const storage = memoryStorage()
    const settings: Settings = { instrumentId: 'cello', refA4: 432, lang: 'zh-Hant', navCollapsed: true }
    createSettingsStore(storage).save(settings)
    expect(createSettingsStore(storage).load()).toEqual(settings)
    const raw = JSON.parse(storage.getItem(STORAGE_KEY)!)
    expect(raw).toEqual({
      version: SCHEMA_VERSION,
      customTunings: [],
      selection: { instrumentId: 'cello', tuningId: 'cello.standard' },
      refA4: 432,
      lang: 'zh-Hant',
      navCollapsed: true,
    })
  })

  it('記住 side menu 收合狀態；舊版資料沒有此欄位或格式錯誤時視為展開', () => {
    const storage = memoryStorage()
    createSettingsStore(storage).save({ ...defaultSettings(), navCollapsed: true })
    expect(createSettingsStore(storage).load().navCollapsed).toBe(true)

    const legacy = createSettingsStore(memoryStorage({ [STORAGE_KEY]: stored() }))
    expect(legacy.load().navCollapsed).toBe(false)
    expect(legacy.status).toBe('ok')

    const invalid = createSettingsStore(memoryStorage({ [STORAGE_KEY]: stored({ navCollapsed: 'yes', refA4: 441 }) }))
    expect(invalid.load()).toMatchObject({ navCollapsed: false, refA4: 441 })
  })

  it('舊版資料的自訂調弦被忽略，選取中的自訂調弦退回標準調弦', () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: stored({
        customTunings: [custom],
        selection: { instrumentId: 'guitar', tuningId: custom.id },
        refA4: 432,
        lang: 'zh-Hant',
      }),
    })
    const store = createSettingsStore(storage)
    expect(store.load()).toEqual({ instrumentId: 'guitar', refA4: 432, lang: 'zh-Hant', navCollapsed: false })
    expect(store.status).toBe('ok')
  })

  it('舊版資料的替代調弦退回標準調弦，參考音高照常套用', () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: stored({ selection: { instrumentId: 'guitar', tuningId: 'guitar.dropD' }, refA4: 432 }),
    })
    const store = createSettingsStore(storage)
    expect(store.load()).toEqual({ instrumentId: 'guitar', refA4: 432, lang: null, navCollapsed: false })
    expect(store.status).toBe('ok')

    // 再次儲存後，舊的調弦選擇被標準調弦取代
    store.save(store.load())
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).selection.tuningId).toBe('guitar.standard')
  })

  it('舊版資料選取 Cello 低音自訂調弦時，偵測範圍依 Cello 標準調弦計算', () => {
    const lowCello = { ...custom, id: 'low-cello', instrumentId: 'cello', strings: [33, 43, 50, 57] } // A1 G2 D3 A3
    const settings = createSettingsStore(
      memoryStorage({
        [STORAGE_KEY]: stored({ customTunings: [lowCello], selection: { instrumentId: 'cello', tuningId: 'low-cello' } }),
      }),
    ).load()
    expect(settings.instrumentId).toBe('cello')
    const tuning = standardTuning(findInstrument('cello')!)
    expect(detectionSettings(tuning, settings.refA4, 48000).range.minHz).toBeCloseTo(55.0, 1)
  })

  it('舊版資料的自訂調弦格式錯誤也不影響其他設定', () => {
    const settings = createSettingsStore(memoryStorage({ [STORAGE_KEY]: stored({ customTunings: 'x', refA4: 441 }) })).load()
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
    ['selection 沒有樂器', stored({ selection: { tuningId: 'guitar.standard' } })],
  ])('拒絕 %s', (_, raw) => {
    expect(parseStored(raw)).toBeNull()
  })
})

describe('resolveInstrumentId', () => {
  it('未知樂器退回預設樂器', () => {
    expect(resolveInstrumentId('bass')).toBe('violin')
    expect(resolveInstrumentId('cello')).toBe('cello')
  })
})

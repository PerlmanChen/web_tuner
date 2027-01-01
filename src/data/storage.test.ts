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
  it('預設為 Guitar Standard、A4 = 440 Hz 且未選語言', () => {
    expect(defaultSettings()).toEqual({
      customTunings: [],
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

  it('自訂調弦、參考音高與語言可來回存取', () => {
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
    ['自訂調弦欄位錯誤', stored({ customTunings: 'x' })],
    ['參考音高超出範圍', stored({ refA4: 400 })],
    ['參考音高非整數', stored({ refA4: 440.5 })],
    ['未知語言', stored({ lang: 'fr' })],
    ['selection 無效', stored({ selection: null })],
    ['自訂調弦指向未知樂器', stored({ customTunings: [{ ...custom, instrumentId: 'bass' }] })],
    ['自訂調弦弦數錯誤', stored({ customTunings: [{ ...custom, strings: [40, 45] }] })],
    ['自訂調弦名稱為空', stored({ customTunings: [{ ...custom, name: ' ' }] })],
    ['自訂調弦被標記為內建', stored({ customTunings: [{ ...custom, builtIn: true }] })],
    ['自訂調弦音高超出範圍', stored({ customTunings: [{ ...custom, strings: [0, 45, 50, 55, 59, 64] }] })],
    ['自訂調弦非物件', stored({ customTunings: [null] })],
    ['自訂調弦 id 重複', stored({ customTunings: [custom, custom] })],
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

  it('不會選到屬於其他樂器的自訂調弦', () => {
    const settings = { ...defaultSettings(), customTunings: [custom], selection: { instrumentId: 'cello', tuningId: custom.id } }
    expect(resolveSelection(settings).tuningId).toBe('cello.standard')
  })
})

describe('isPitchInRange', () => {
  it('接受 16 Hz 到 4200 Hz，超出則拒絕', () => {
    expect(isPitchInRange(36, 440)).toBe(true) // C2
    expect(isPitchInRange(12, 440)).toBe(true) // C0, about 16.35 Hz
    expect(isPitchInRange(11, 440)).toBe(false) // B-1, about 15.4 Hz
    expect(isPitchInRange(108, 440)).toBe(true) // C8, about 4186 Hz
    expect(isPitchInRange(109, 440)).toBe(false) // about 4435 Hz
    expect(isPitchInRange(40.5, 440)).toBe(false)
  })
})

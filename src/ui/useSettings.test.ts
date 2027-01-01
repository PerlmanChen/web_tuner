import { act, renderHook } from '@testing-library/react'
import { createSettingsStore, STORAGE_KEY } from '../data/storage'
import { useSettings } from './useSettings'

describe('useSettings', () => {
  afterEach(() => localStorage.clear())

  it('載入、更新並儲存設定', () => {
    const store = createSettingsStore()
    const { result } = renderHook(() => useSettings(store))
    expect(result.current.storageStatus).toBe('empty')

    act(() => result.current.update((s) => ({ ...s, refA4: 442 })))
    expect(result.current.settings.refA4).toBe(442)
    expect(result.current.storageStatus).toBe('ok')
    expect(createSettingsStore().load().refA4).toBe(442)
  })

  it('沒有變更就不儲存，保留損毀的資料', () => {
    localStorage.setItem(STORAGE_KEY, 'broken')
    const store = createSettingsStore()
    const { result } = renderHook(() => useSettings(store))
    expect(result.current.storageStatus).toBe('corrupt')
    act(() => result.current.update((s) => s))
    expect(localStorage.getItem(STORAGE_KEY)).toBe('broken')
  })
})

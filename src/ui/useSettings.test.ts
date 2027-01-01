import { act, renderHook } from '@testing-library/react'
import { createSettingsStore, STORAGE_KEY } from '../data/storage'
import { useSettings } from './useSettings'

describe('useSettings', () => {
  afterEach(() => localStorage.clear())

  it('loads, updates and saves settings', () => {
    const store = createSettingsStore()
    const { result } = renderHook(() => useSettings(store))
    expect(result.current.storageStatus).toBe('empty')

    act(() => result.current.update((s) => ({ ...s, refA4: 442 })))
    expect(result.current.settings.refA4).toBe(442)
    expect(result.current.storageStatus).toBe('ok')
    expect(createSettingsStore().load().refA4).toBe(442)
  })

  it('does not save when nothing changed, keeping corrupt data intact', () => {
    localStorage.setItem(STORAGE_KEY, 'broken')
    const store = createSettingsStore()
    const { result } = renderHook(() => useSettings(store))
    expect(result.current.storageStatus).toBe('corrupt')
    act(() => result.current.update((s) => s))
    expect(localStorage.getItem(STORAGE_KEY)).toBe('broken')
  })
})

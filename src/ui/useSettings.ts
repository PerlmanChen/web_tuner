import { useCallback, useState } from 'react'
import type { LoadStatus, Settings, SettingsStore } from '../data/storage'

export type SettingsApi = {
  settings: Settings
  storageStatus: LoadStatus
  /** Applies a user change and saves it. */
  update(change: (current: Settings) => Settings): void
}

export function useSettings(store: SettingsStore): SettingsApi {
  const [settings, setSettings] = useState<Settings>(() => store.load())
  const [storageStatus, setStorageStatus] = useState<LoadStatus>(() => store.status)

  const update = useCallback(
    (change: (current: Settings) => Settings) => {
      setSettings((current) => {
        const next = change(current)
        if (next !== current) store.save(next)
        return next
      })
      setStorageStatus(store.status)
    },
    [store],
  )

  return { settings, storageStatus, update }
}

import { useCallback, useEffect, useRef, useState } from 'react'

export type UpdateApi = {
  /** 註冊 service worker，有新版本時呼叫 onNeedRefresh。回傳套用更新的函式。 */
  subscribe(onNeedRefresh: () => void): (reloadPage?: boolean) => Promise<void>
}

/** 預設實作會動態載入 vite-plugin-pwa 的虛擬模組，讓測試環境不需要它。 */
export const defaultUpdateApi: UpdateApi = {
  subscribe(onNeedRefresh) {
    let apply: ((reloadPage?: boolean) => Promise<void>) | null = null
    void import('virtual:pwa-register')
      .then(({ registerSW }) => {
        apply = registerSW({ immediate: true, onNeedRefresh })
      })
      .catch(() => {
        // 沒有 service worker（例如 dev server）時就不提供更新流程。
      })
    return async (reloadPage) => apply?.(reloadPage)
  },
}

export type UpdateState = {
  /** 有新版本等待套用。 */
  needRefresh: boolean
  /** 套用更新並重新載入；進行中的聆聽會在重新載入時結束。 */
  update(): void
  /** 暫時關掉提示，下次開啟 App 仍會再提醒。 */
  dismiss(): void
}

export function useServiceWorkerUpdate(api: UpdateApi = defaultUpdateApi): UpdateState {
  const [needRefresh, setNeedRefresh] = useState(false)
  // 套用更新的函式不影響畫面，所以放 ref，不另外觸發 render。
  const applyRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null)

  useEffect(() => {
    applyRef.current = api.subscribe(() => setNeedRefresh(true))
    return () => {
      applyRef.current = null
    }
  }, [api])

  const update = useCallback(() => {
    void applyRef.current?.(true)
    setNeedRefresh(false)
  }, [])

  const dismiss = useCallback(() => setNeedRefresh(false), [])

  return { needRefresh, update, dismiss }
}

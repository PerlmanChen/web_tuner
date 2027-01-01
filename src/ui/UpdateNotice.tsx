import { useI18n } from '../data/i18n/context'
import type { UpdateState } from '../pwa/updates'

/** 有新版本時顯示提示；套用與否由使用者決定，不中斷進行中的聆聽。 */
export function UpdateNotice({ state }: { state: UpdateState }) {
  const { t } = useI18n()
  if (!state.needRefresh) return null

  return (
    <div className="update-notice" role="status">
      <p>{t('update.available')}</p>
      <button type="button" className="update-apply" onClick={state.update}>
        {t('update.reload')}
      </button>
      <button type="button" onClick={state.dismiss}>
        {t('update.dismiss')}
      </button>
    </div>
  )
}

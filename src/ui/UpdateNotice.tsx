import { Button } from '@/components/ui/button'
import { useI18n } from '../data/i18n/context'
import type { UpdateState } from '../pwa/updates'

/** 有新版本時顯示提示；套用與否由使用者決定，不中斷進行中的聆聽。 */
export function UpdateNotice({ state }: { state: UpdateState }) {
  const { t } = useI18n()
  if (!state.needRefresh) return null

  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-lg border-l-4 border-in-tune bg-card px-[0.8rem] py-[0.6rem]"
      role="status"
    >
      <p className="m-0 flex-[1_1_12rem]">{t('update.available')}</p>
      <Button className="bg-in-tune font-semibold text-[#06210f] hover:bg-in-tune/90" onClick={state.update}>
        {t('update.reload')}
      </Button>
      <Button variant="secondary" onClick={state.dismiss}>
        {t('update.dismiss')}
      </Button>
    </div>
  )
}

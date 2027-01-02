import { useI18n } from '../../data/i18n/context'
import { type Instrument, stringLabels } from '../../data/instruments'

/** 目前樂器與各弦音名；點按後開啟設定頁面變更樂器。 */
export function InstrumentSummary({ instrument, onOpenSettings }: { instrument: Instrument; onOpenSettings(): void }) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      className="flex min-h-tap w-full cursor-pointer flex-wrap items-baseline gap-x-3 rounded-lg border border-border bg-card px-[0.8rem] py-2 text-left"
      onClick={onOpenSettings}
      data-testid="instrument-summary"
    >
      <span className="font-semibold">{t(instrument.nameKey)}</span>
      <span className="text-muted-foreground tabular-nums">{stringLabels(instrument.tuning).join(' ')}</span>
      <span className="sr-only">{t('summary.hint')}</span>
    </button>
  )
}

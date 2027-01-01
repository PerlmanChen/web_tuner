import { useI18n } from '../data/i18n/context'
import { stringLabels, type Tuning } from '../data/instruments'

type Props = {
  tuning: Tuning
  /** Manually selected string, or null when the target follows detection. */
  manualString: number | null
  /** String the tuner is currently measuring against. */
  targetIndex: number | null
  onSelect(index: number | null): void
}

/**
 * 維持 role="group" 內的 button：aria-pressed 表示使用者手動指定的弦，
 * aria-current 表示目前正在量測的弦，兩者是不同的狀態。
 */
const stringButtonClass =
  'min-h-tap min-w-tap cursor-pointer rounded-lg border border-border bg-card px-[0.7rem] text-foreground tabular-nums aria-[current=true]:border-primary aria-[current=true]:text-primary aria-pressed:border-primary aria-pressed:bg-secondary'

export function StringList({ tuning, manualString, targetIndex, onSelect }: Props) {
  const { t } = useI18n()
  const labels = stringLabels(tuning)

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={t('strings.label')}>
      <button
        type="button"
        className={stringButtonClass}
        aria-pressed={manualString === null}
        title={t('strings.autoHint')}
        onClick={() => onSelect(null)}
      >
        {t('strings.auto')}
      </button>
      {labels.map((note, index) => {
        const isTarget = targetIndex === index
        return (
          <button
            key={`${note}-${index}`}
            type="button"
            className={stringButtonClass}
            aria-pressed={manualString === index}
            aria-current={isTarget ? 'true' : undefined}
            aria-label={t('strings.select', { note })}
            onClick={() => onSelect(index)}
          >
            {note}
          </button>
        )
      })}
    </div>
  )
}

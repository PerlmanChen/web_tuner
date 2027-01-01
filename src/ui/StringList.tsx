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

export function StringList({ tuning, manualString, targetIndex, onSelect }: Props) {
  const { t } = useI18n()
  const labels = stringLabels(tuning)

  return (
    <div className="string-list" role="group" aria-label={t('strings.label')}>
      <button
        type="button"
        className={`string-auto${manualString === null ? ' is-active' : ''}`}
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
            className={`string-button${isTarget ? ' is-target' : ''}`}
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

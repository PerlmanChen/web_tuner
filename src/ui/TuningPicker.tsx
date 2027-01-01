import { useId } from 'react'
import { useI18n } from '../data/i18n/context'
import { findInstrument, INSTRUMENTS, type Tuning } from '../data/instruments'
import type { Settings } from '../data/storage'

type Props = {
  settings: Settings
  onInstrumentChange(instrumentId: string): void
  onTuningChange(tuningId: string): void
}

/** Tuning names are translated. */
export function useTuningLabel(): (tuning: Tuning) => string {
  const { t } = useI18n()
  return (tuning) => t(tuning.nameKey)
}

export function TuningPicker({ settings, onInstrumentChange, onTuningChange }: Props) {
  const { t } = useI18n()
  const label = useTuningLabel()
  const instrumentId = useId()
  const tuningId = useId()

  const builtIn = findInstrument(settings.selection.instrumentId)?.tunings ?? []

  return (
    <div className="tuning-picker">
      <div className="field">
        <label htmlFor={instrumentId}>{t('instrument.label')}</label>
        <select
          id={instrumentId}
          value={settings.selection.instrumentId}
          onChange={(e) => onInstrumentChange(e.target.value)}
        >
          {INSTRUMENTS.map((instrument) => (
            <option key={instrument.id} value={instrument.id}>
              {t(instrument.nameKey)}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor={tuningId}>{t('tuning.label')}</label>
        <select id={tuningId} value={settings.selection.tuningId} onChange={(e) => onTuningChange(e.target.value)}>
          <optgroup label={t('tuning.builtIn')}>
            {builtIn.map((tuning) => (
              <option key={tuning.id} value={tuning.id}>
                {label(tuning)}
              </option>
            ))}
          </optgroup>
        </select>
      </div>
    </div>
  )
}

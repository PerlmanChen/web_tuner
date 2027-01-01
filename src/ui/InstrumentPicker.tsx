import { useId } from 'react'
import { useI18n } from '../data/i18n/context'
import { INSTRUMENTS } from '../data/instruments'

type Props = { instrumentId: string; onChange(instrumentId: string): void }

export function InstrumentPicker({ instrumentId, onChange }: Props) {
  const { t } = useI18n()
  const id = useId()

  return (
    <div className="instrument-picker">
      <div className="field">
        <label htmlFor={id}>{t('instrument.label')}</label>
        <select id={id} value={instrumentId} onChange={(e) => onChange(e.target.value)}>
          {INSTRUMENTS.map((instrument) => (
            <option key={instrument.id} value={instrument.id}>
              {t(instrument.nameKey)}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

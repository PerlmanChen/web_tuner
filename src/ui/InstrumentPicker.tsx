import { useId } from 'react'
import { useI18n } from '../data/i18n/context'
import { INSTRUMENTS } from '../data/instruments'
import { fieldClass, labelClass, selectClass } from './field'

type Props = { instrumentId: string; onChange(instrumentId: string): void }

export function InstrumentPicker({ instrumentId, onChange }: Props) {
  const { t } = useI18n()
  const id = useId()

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
      <div className={fieldClass}>
        <label htmlFor={id} className={labelClass}>
          {t('instrument.label')}
        </label>
        <select id={id} className={selectClass} value={instrumentId} onChange={(e) => onChange(e.target.value)}>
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

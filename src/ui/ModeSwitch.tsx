import { useI18n } from '../data/i18n/context'

export type Mode = 'chromatic' | 'instrument'

type Props = { mode: Mode; onChange(mode: Mode): void }

const MODES: Mode[] = ['chromatic', 'instrument']

export function ModeSwitch({ mode, onChange }: Props) {
  const { t } = useI18n()
  return (
    <fieldset className="mode-switch">
      <legend>{t('mode.label')}</legend>
      {MODES.map((value) => (
        <label key={value} className="mode-option">
          <input
            type="radio"
            name="tuner-mode"
            value={value}
            checked={mode === value}
            onChange={() => onChange(value)}
          />
          <span>{t(value === 'chromatic' ? 'mode.chromatic' : 'mode.instrument')}</span>
        </label>
      ))}
    </fieldset>
  )
}

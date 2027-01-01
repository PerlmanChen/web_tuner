import { useId, useState } from 'react'
import { useI18n } from '../data/i18n/context'
import { DEFAULT_REF_A4 } from '../dsp/note'
import { MAX_REF_A4, MIN_REF_A4 } from '../data/storage'

type Props = { refA4: number; onChange(refA4: number): void }

const clamp = (value: number) => Math.min(MAX_REF_A4, Math.max(MIN_REF_A4, Math.round(value)))

/** A4 reference pitch, 415-466 Hz in 1 Hz steps. Out-of-range input is clamped, with a notice. */
export function RefPitchControl({ refA4, onChange }: Props) {
  const { t } = useI18n()
  const id = useId()
  // refA4 只會因為這個元件自己的操作而改變，所以不需要再從 prop 同步回來。
  const [text, setText] = useState(String(refA4))
  const [clamped, setClamped] = useState<number | null>(null)

  const commit = (raw: string) => {
    const value = Number(raw)
    if (raw.trim() === '' || !Number.isFinite(value)) {
      setText(String(refA4))
      setClamped(null)
      return
    }
    const next = clamp(value)
    setClamped(next === Math.round(value) ? null : next)
    setText(String(next))
    if (next !== refA4) onChange(next)
  }

  return (
    <div className="ref-pitch">
      <div className="field">
        <label htmlFor={id}>{t('refPitch.label')}</label>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={MIN_REF_A4}
          max={MAX_REF_A4}
          step={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit((e.target as HTMLInputElement).value)
          }}
        />
      </div>

      <button
        type="button"
        // 不讓按下時先 blur 輸入框：blur 會清掉提示並移動版面，使這次點擊落空
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          setClamped(null)
          setText(String(DEFAULT_REF_A4))
          onChange(DEFAULT_REF_A4)
        }}
      >
        {t('refPitch.reset')}
      </button>

      {clamped !== null && (
        <p className="notice" role="alert">
          {t('refPitch.clamped', { min: MIN_REF_A4, max: MAX_REF_A4, value: clamped })}
        </p>
      )}
    </div>
  )
}

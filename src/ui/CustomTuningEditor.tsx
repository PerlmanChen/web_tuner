import { useId, useState } from 'react'
import { MAX_NAME_LENGTH, saveCustomTuning, type TuningError } from '../data/customTunings'
import type { MessageKey } from '../data/i18n/catalogs'
import { useI18n } from '../data/i18n/context'
import type { Settings } from '../data/storage'
import { midiToName, nameToMidi } from '../dsp/note'

/** Tuning being edited: no id when creating or copying from a built-in. */
export type EditorTarget = { id?: string; instrumentId: string; name: string; strings: number[] }

type Props = {
  settings: Settings
  target: EditorTarget
  onSaved(next: Settings): void
  onCancel(): void
}

type FieldError = { key: MessageKey; params?: Record<string, string | number>; stringIndex?: number }

function toFieldError(error: TuningError): FieldError {
  switch (error.kind) {
    case 'nameRequired':
      return { key: 'custom.error.nameRequired' }
    case 'nameTooLong':
      return { key: 'custom.error.nameTooLong', params: { max: MAX_NAME_LENGTH } }
    case 'pitchOutOfRange':
      return {
        key: 'custom.error.pitchOutOfRange',
        params: { n: error.stringIndex + 1 },
        stringIndex: error.stringIndex,
      }
    default:
      return { key: 'custom.error.generic' }
  }
}

export function CustomTuningEditor({ settings, target, onSaved, onCancel }: Props) {
  const { t } = useI18n()
  const formId = useId()
  const [name, setName] = useState(target.name)
  const [notes, setNotes] = useState(() => target.strings.map((midi) => midiToName(midi)))
  const [error, setError] = useState<FieldError | null>(null)

  const submit = () => {
    const strings: number[] = []
    for (const [index, text] of notes.entries()) {
      const midi = nameToMidi(text)
      if (midi === null) {
        setError({ key: 'custom.error.invalidNote', params: { n: index + 1 }, stringIndex: index })
        return
      }
      strings.push(midi)
    }

    const result = saveCustomTuning(settings, { id: target.id, instrumentId: target.instrumentId, name, strings })
    if (!result.ok) {
      setError(toFieldError(result.error))
      return
    }
    setError(null)
    onSaved(result.settings)
  }

  return (
    <form
      className="custom-editor"
      aria-labelledby={`${formId}-title`}
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <h2 id={`${formId}-title`}>{t('custom.editorTitle')}</h2>

      <div className="field">
        <label htmlFor={`${formId}-name`}>{t('custom.name')}</label>
        <input
          id={`${formId}-name`}
          value={name}
          maxLength={MAX_NAME_LENGTH * 2}
          aria-invalid={error?.stringIndex === undefined && error !== null}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="custom-strings">
        {notes.map((note, index) => (
          <div className="field" key={index}>
            <label htmlFor={`${formId}-string-${index}`}>{t('custom.string', { n: index + 1 })}</label>
            <input
              id={`${formId}-string-${index}`}
              value={note}
              inputMode="text"
              autoCapitalize="characters"
              aria-invalid={error?.stringIndex === index}
              onChange={(e) =>
                setNotes((current) => current.map((value, i) => (i === index ? e.target.value : value)))
              }
            />
          </div>
        ))}
      </div>

      {error && (
        <p className="error" role="alert">
          {t(error.key, error.params)}
        </p>
      )}

      <div className="custom-actions">
        <button type="submit">{t('custom.save')}</button>
        <button type="button" onClick={onCancel}>
          {t('custom.cancel')}
        </button>
      </div>
    </form>
  )
}

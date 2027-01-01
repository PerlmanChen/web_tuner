import { useId, useState } from 'react'
import { deleteCustomTuning, draftFrom, renameCustomTuning } from '../data/customTunings'
import { useI18n } from '../data/i18n/context'
import type { Tuning } from '../data/instruments'
import type { Settings } from '../data/storage'
import { CustomTuningEditor, type EditorTarget } from './CustomTuningEditor'
import { useTuningLabel } from './TuningPicker'

type Props = {
  settings: Settings
  /** Currently selected tuning, built-in or custom. */
  tuning: Tuning
  onSettingsChange(next: Settings): void
}

type Dialog = { kind: 'edit'; target: EditorTarget } | { kind: 'rename' } | { kind: 'delete' } | null

/** Actions on the selected tuning: copy a built-in, or edit, rename and delete a custom one. */
export function TuningManager({ settings, tuning, onSettingsChange }: Props) {
  const { t } = useI18n()
  const label = useTuningLabel()
  const fieldId = useId()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [renameValue, setRenameValue] = useState('')
  const [renameError, setRenameError] = useState(false)

  const close = () => {
    setDialog(null)
    setRenameError(false)
  }

  const apply = (next: Settings) => {
    onSettingsChange(next)
    close()
  }

  if (dialog?.kind === 'edit') {
    return (
      <CustomTuningEditor settings={settings} target={dialog.target} onSaved={apply} onCancel={close} />
    )
  }

  return (
    <div className="tuning-manager">
      {tuning.builtIn ? (
        <button
          type="button"
          onClick={() =>
            setDialog({
              kind: 'edit',
              target: { ...draftFrom(tuning, settings.selection.instrumentId, label(tuning)) },
            })
          }
        >
          {t('custom.copy')}
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={() =>
              setDialog({
                kind: 'edit',
                target: {
                  id: tuning.id,
                  instrumentId: settings.selection.instrumentId,
                  name: label(tuning),
                  strings: [...tuning.strings],
                },
              })
            }
          >
            {t('custom.edit')}
          </button>
          <button
            type="button"
            onClick={() => {
              setRenameValue(label(tuning))
              setDialog({ kind: 'rename' })
            }}
          >
            {t('custom.rename')}
          </button>
          <button type="button" onClick={() => setDialog({ kind: 'delete' })}>
            {t('custom.delete')}
          </button>
        </>
      )}

      {dialog?.kind === 'rename' && (
        <form
          className="rename-form"
          onSubmit={(e) => {
            e.preventDefault()
            const result = renameCustomTuning(settings, tuning.id, renameValue)
            if (result.ok) apply(result.settings)
            else setRenameError(true)
          }}
        >
          <div className="field">
            <label htmlFor={`${fieldId}-rename`}>{t('custom.name')}</label>
            <input
              id={`${fieldId}-rename`}
              value={renameValue}
              aria-invalid={renameError}
              onChange={(e) => {
                setRenameValue(e.target.value)
                setRenameError(false)
              }}
            />
          </div>
          {renameError && (
            <p className="error" role="alert">
              {t('custom.error.nameRequired')}
            </p>
          )}
          <button type="submit">{t('custom.save')}</button>
          <button type="button" onClick={close}>
            {t('custom.cancel')}
          </button>
        </form>
      )}

      {dialog?.kind === 'delete' && (
        <div className="confirm" role="alertdialog" aria-label={t('custom.deleteConfirm', { name: label(tuning) })}>
          <p>{t('custom.deleteConfirm', { name: label(tuning) })}</p>
          <button
            type="button"
            onClick={() => {
              const result = deleteCustomTuning(settings, tuning.id)
              if (result.ok) apply(result.settings)
              else close()
            }}
          >
            {t('custom.delete')}
          </button>
          <button type="button" onClick={close}>
            {t('custom.cancel')}
          </button>
        </div>
      )}
    </div>
  )
}

import { type CustomTuning, findInstrument, isPitchInRange, standardTuning, type Tuning } from './instruments'
import type { Settings } from './storage'

export const MAX_NAME_LENGTH = 40

export type TuningDraft = {
  /** Present when editing an existing custom tuning. */
  id?: string
  instrumentId: string
  name: string
  strings: number[]
}

export type TuningError =
  | { kind: 'unknownInstrument' }
  | { kind: 'notFound' }
  | { kind: 'nameRequired' }
  | { kind: 'nameTooLong' }
  | { kind: 'stringCount'; expected: number }
  | { kind: 'pitchOutOfRange'; stringIndex: number }

export type Result = { ok: true; settings: Settings; tuning?: CustomTuning } | { ok: false; error: TuningError }

const fail = (error: TuningError): Result => ({ ok: false, error })

function defaultId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export function validateName(name: string): TuningError | null {
  const trimmed = name.trim()
  if (trimmed === '') return { kind: 'nameRequired' }
  if (trimmed.length > MAX_NAME_LENGTH) return { kind: 'nameTooLong' }
  return null
}

/** Checks string count against the instrument and every pitch against 16-4200 Hz. Order is not checked. */
export function validateStrings(instrumentId: string, strings: readonly number[], refA4: number): TuningError | null {
  const instrument = findInstrument(instrumentId)
  if (!instrument) return { kind: 'unknownInstrument' }
  const expected = standardTuning(instrument).strings.length
  if (strings.length !== expected) return { kind: 'stringCount', expected }
  const bad = strings.findIndex((m) => !isPitchInRange(m, refA4))
  return bad === -1 ? null : { kind: 'pitchOutOfRange', stringIndex: bad }
}

/** Starts a custom draft from any tuning, e.g. "copy as custom" on a built-in. */
export function draftFrom(tuning: Tuning, instrumentId: string, name: string): TuningDraft {
  return { instrumentId, name, strings: [...tuning.strings] }
}

/** Creates (no id) or updates (with id) a custom tuning and selects it. */
export function saveCustomTuning(settings: Settings, draft: TuningDraft, newId: () => string = defaultId): Result {
  const error = validateName(draft.name) ?? validateStrings(draft.instrumentId, draft.strings, settings.refA4)
  if (error) return fail(error)

  const existing = draft.id ? settings.customTunings.find((t) => t.id === draft.id) : undefined
  if (draft.id && (!existing || existing.instrumentId !== draft.instrumentId)) return fail({ kind: 'notFound' })

  const tuning: CustomTuning = {
    id: existing?.id ?? newId(),
    name: draft.name.trim(),
    instrumentId: draft.instrumentId,
    strings: [...draft.strings],
    builtIn: false,
  }
  const customTunings = existing
    ? settings.customTunings.map((t) => (t.id === tuning.id ? tuning : t))
    : [...settings.customTunings, tuning]

  return {
    ok: true,
    tuning,
    settings: { ...settings, customTunings, selection: { instrumentId: tuning.instrumentId, tuningId: tuning.id } },
  }
}

export function renameCustomTuning(settings: Settings, id: string, name: string): Result {
  const error = validateName(name)
  if (error) return fail(error)
  const existing = settings.customTunings.find((t) => t.id === id)
  if (!existing) return fail({ kind: 'notFound' })
  const tuning = { ...existing, name: name.trim() }
  return {
    ok: true,
    tuning,
    settings: { ...settings, customTunings: settings.customTunings.map((t) => (t.id === id ? tuning : t)) },
  }
}

/** Deletes a custom tuning; if it was selected, selects the instrument's Standard tuning. Built-ins cannot be deleted. */
export function deleteCustomTuning(settings: Settings, id: string): Result {
  const existing = settings.customTunings.find((t) => t.id === id)
  if (!existing) return fail({ kind: 'notFound' })
  const customTunings = settings.customTunings.filter((t) => t.id !== id)
  const instrument = findInstrument(existing.instrumentId)!
  const selection =
    settings.selection.tuningId === id
      ? { instrumentId: existing.instrumentId, tuningId: standardTuning(instrument).id }
      : settings.selection
  return { ok: true, settings: { ...settings, customTunings, selection } }
}

/** Built-in tunings followed by the user's custom tunings for an instrument. */
export function tuningsFor(settings: Settings, instrumentId: string): Tuning[] {
  const instrument = findInstrument(instrumentId)
  if (!instrument) return []
  return [...instrument.tunings, ...settings.customTunings.filter((t) => t.instrumentId === instrumentId)]
}

export function findTuning(settings: Settings, instrumentId: string, tuningId: string): Tuning | undefined {
  return tuningsFor(settings, instrumentId).find((t) => t.id === tuningId)
}

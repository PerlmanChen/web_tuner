import {
  deleteCustomTuning,
  draftFrom,
  findTuning,
  MAX_NAME_LENGTH,
  renameCustomTuning,
  saveCustomTuning,
  tuningsFor,
  validateStrings,
} from './customTunings'
import { findInstrument, standardTuning, stringLabels } from './instruments'
import { defaultSettings, type Settings } from './storage'

const guitar = findInstrument('guitar')!
const ids = () => {
  let n = 0
  return () => `c${++n}`
}

function createLowC(settings: Settings = defaultSettings()) {
  const draft = draftFrom(standardTuning(guitar), 'guitar', 'Low C')
  draft.strings[0] = 36 // string 6 -> C2
  const result = saveCustomTuning(settings, draft, ids())
  if (!result.ok) throw new Error(result.error.kind)
  return result
}

describe('saveCustomTuning', () => {
  it('creates a guitar tuning with string 6 set to C2, lists it and selects it', () => {
    const { settings, tuning } = createLowC()
    expect(tuning).toMatchObject({ id: 'c1', name: 'Low C', instrumentId: 'guitar', builtIn: false })
    expect(stringLabels(tuning!)).toEqual(['C2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    expect(tuningsFor(settings, 'guitar').map((t) => t.id)).toContain('c1')
    expect(settings.selection).toEqual({ instrumentId: 'guitar', tuningId: 'c1' })
    expect(findTuning(settings, 'guitar', 'c1')).toEqual(tuning)
  })

  it('accepts strings in non-ascending order and keeps the entered order', () => {
    const result = saveCustomTuning(
      defaultSettings(),
      { instrumentId: 'guitar', name: 'Odd', strings: [64, 40, 59, 45, 55, 50] },
      ids(),
    )
    expect(result.ok && result.tuning!.strings).toEqual([64, 40, 59, 45, 55, 50])
  })

  it('rejects a pitch outside 16-4200 Hz and names the string', () => {
    const result = saveCustomTuning(defaultSettings(), { instrumentId: 'guitar', name: 'X', strings: [40, 45, 50, 55, 59, 120] })
    expect(result).toEqual({ ok: false, error: { kind: 'pitchOutOfRange', stringIndex: 5 } })
  })

  it('keeps the instrument string count', () => {
    const result = saveCustomTuning(defaultSettings(), { instrumentId: 'guitar', name: 'X', strings: [40, 45, 50, 55] })
    expect(result).toEqual({ ok: false, error: { kind: 'stringCount', expected: 6 } })
  })

  it('requires a non-empty name of limited length and trims it', () => {
    const base = { instrumentId: 'guitar', strings: [...standardTuning(guitar).strings] }
    expect(saveCustomTuning(defaultSettings(), { ...base, name: '  ' })).toEqual({ ok: false, error: { kind: 'nameRequired' } })
    expect(saveCustomTuning(defaultSettings(), { ...base, name: 'x'.repeat(MAX_NAME_LENGTH + 1) })).toEqual({
      ok: false,
      error: { kind: 'nameTooLong' },
    })
    const ok = saveCustomTuning(defaultSettings(), { ...base, name: '  Mine ' }, ids())
    expect(ok.ok && ok.tuning!.name).toBe('Mine')
  })

  it('rejects an unknown instrument', () => {
    const result = saveCustomTuning(defaultSettings(), { instrumentId: 'bass', name: 'X', strings: [28] })
    expect(result).toEqual({ ok: false, error: { kind: 'unknownInstrument' } })
  })

  it('updates an existing custom tuning in place', () => {
    const { settings } = createLowC()
    const result = saveCustomTuning(settings, { id: 'c1', instrumentId: 'guitar', name: 'Lower', strings: [35, 45, 50, 55, 59, 64] })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.settings.customTunings).toHaveLength(1)
    expect(result.settings.customTunings[0]).toMatchObject({ id: 'c1', name: 'Lower', strings: [35, 45, 50, 55, 59, 64] })
  })

  it('cannot update a built-in or a tuning of another instrument', () => {
    const { settings } = createLowC()
    const strings = [...standardTuning(guitar).strings]
    expect(saveCustomTuning(settings, { id: 'guitar.standard', instrumentId: 'guitar', name: 'X', strings }).ok).toBe(false)
    const viola = findInstrument('viola')!
    expect(
      saveCustomTuning(settings, { id: 'c1', instrumentId: 'viola', name: 'X', strings: [...standardTuning(viola).strings] }),
    ).toEqual({ ok: false, error: { kind: 'notFound' } })
  })

  it('generates an id by default', () => {
    const result = saveCustomTuning(defaultSettings(), draftFrom(standardTuning(guitar), 'guitar', 'Copy'))
    expect(result.ok && result.tuning!.id).toMatch(/.+/)
  })

  it('validates pitch against the current reference pitch', () => {
    expect(validateStrings('violin', [55, 62, 69, 76], 440)).toBeNull()
  })
})

describe('draftFrom (copy as custom)', () => {
  it('copies the strings of a built-in without sharing the array', () => {
    const builtIn = standardTuning(guitar)
    const draft = draftFrom(builtIn, 'guitar', 'Copy')
    draft.strings[0] = 30
    expect(builtIn.strings[0]).toBe(40)
  })
})

describe('renameCustomTuning', () => {
  it('renames a custom tuning', () => {
    const { settings } = createLowC()
    const result = renameCustomTuning(settings, 'c1', 'Baritone-ish')
    expect(result.ok && result.settings.customTunings[0]!.name).toBe('Baritone-ish')
  })

  it('does not rename built-ins or accept empty names', () => {
    const { settings } = createLowC()
    expect(renameCustomTuning(settings, 'guitar.standard', 'X')).toEqual({ ok: false, error: { kind: 'notFound' } })
    expect(renameCustomTuning(settings, 'c1', '')).toEqual({ ok: false, error: { kind: 'nameRequired' } })
  })
})

describe('deleteCustomTuning', () => {
  it('removes the selected custom tuning and selects the Standard tuning', () => {
    const { settings } = createLowC()
    const result = deleteCustomTuning(settings, 'c1')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.settings.customTunings).toEqual([])
    expect(result.settings.selection).toEqual({ instrumentId: 'guitar', tuningId: 'guitar.standard' })
  })

  it('keeps the selection when another tuning is selected', () => {
    const { settings } = createLowC()
    const other = { ...settings, selection: { instrumentId: 'guitar', tuningId: 'guitar.dropD' } }
    const result = deleteCustomTuning(other, 'c1')
    expect(result.ok && result.settings.selection.tuningId).toBe('guitar.dropD')
  })

  it('refuses to delete built-in tunings', () => {
    expect(deleteCustomTuning(defaultSettings(), 'guitar.standard')).toEqual({ ok: false, error: { kind: 'notFound' } })
  })
})

describe('tuningsFor', () => {
  it('lists built-ins first, then custom tunings of that instrument only', () => {
    const { settings } = createLowC()
    expect(tuningsFor(settings, 'guitar').map((t) => t.id)).toEqual([
      'guitar.standard',
      'guitar.dropD',
      'guitar.dadgad',
      'guitar.openG',
      'guitar.halfStepDown',
      'c1',
    ])
    expect(tuningsFor(settings, 'cello').map((t) => t.id)).toEqual(['cello.standard'])
    expect(tuningsFor(settings, 'bass')).toEqual([])
  })
})

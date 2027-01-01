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
  it('建立第 6 弦為 C2 的吉他調弦，列出並選取', () => {
    const { settings, tuning } = createLowC()
    expect(tuning).toMatchObject({ id: 'c1', name: 'Low C', instrumentId: 'guitar', builtIn: false })
    expect(stringLabels(tuning!)).toEqual(['C2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    expect(tuningsFor(settings, 'guitar').map((t) => t.id)).toContain('c1')
    expect(settings.selection).toEqual({ instrumentId: 'guitar', tuningId: 'c1' })
    expect(findTuning(settings, 'guitar', 'c1')).toEqual(tuning)
  })

  it('接受非遞增順序並維持輸入順序', () => {
    const result = saveCustomTuning(
      defaultSettings(),
      { instrumentId: 'guitar', name: 'Odd', strings: [64, 40, 59, 45, 55, 50] },
      ids(),
    )
    expect(result.ok && result.tuning!.strings).toEqual([64, 40, 59, 45, 55, 50])
  })

  it('拒絕超出 16-4200 Hz 的音高並指出是哪條弦', () => {
    const result = saveCustomTuning(defaultSettings(), { instrumentId: 'guitar', name: 'X', strings: [40, 45, 50, 55, 59, 120] })
    expect(result).toEqual({ ok: false, error: { kind: 'pitchOutOfRange', stringIndex: 5 } })
  })

  it('維持樂器的弦數', () => {
    const result = saveCustomTuning(defaultSettings(), { instrumentId: 'guitar', name: 'X', strings: [40, 45, 50, 55] })
    expect(result).toEqual({ ok: false, error: { kind: 'stringCount', expected: 6 } })
  })

  it('名稱不可為空、有長度上限且會去除前後空白', () => {
    const base = { instrumentId: 'guitar', strings: [...standardTuning(guitar).strings] }
    expect(saveCustomTuning(defaultSettings(), { ...base, name: '  ' })).toEqual({ ok: false, error: { kind: 'nameRequired' } })
    expect(saveCustomTuning(defaultSettings(), { ...base, name: 'x'.repeat(MAX_NAME_LENGTH + 1) })).toEqual({
      ok: false,
      error: { kind: 'nameTooLong' },
    })
    const ok = saveCustomTuning(defaultSettings(), { ...base, name: '  Mine ' }, ids())
    expect(ok.ok && ok.tuning!.name).toBe('Mine')
  })

  it('拒絕未知樂器', () => {
    const result = saveCustomTuning(defaultSettings(), { instrumentId: 'bass', name: 'X', strings: [28] })
    expect(result).toEqual({ ok: false, error: { kind: 'unknownInstrument' } })
  })

  it('就地更新既有的自訂調弦', () => {
    const { settings } = createLowC()
    const result = saveCustomTuning(settings, { id: 'c1', instrumentId: 'guitar', name: 'Lower', strings: [35, 45, 50, 55, 59, 64] })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.settings.customTunings).toHaveLength(1)
    expect(result.settings.customTunings[0]).toMatchObject({ id: 'c1', name: 'Lower', strings: [35, 45, 50, 55, 59, 64] })
  })

  it('不能更新內建調弦或其他樂器的調弦', () => {
    const { settings } = createLowC()
    const strings = [...standardTuning(guitar).strings]
    expect(saveCustomTuning(settings, { id: 'guitar.standard', instrumentId: 'guitar', name: 'X', strings }).ok).toBe(false)
    const viola = findInstrument('viola')!
    expect(
      saveCustomTuning(settings, { id: 'c1', instrumentId: 'viola', name: 'X', strings: [...standardTuning(viola).strings] }),
    ).toEqual({ ok: false, error: { kind: 'notFound' } })
  })

  it('預設自動產生 id', () => {
    const result = saveCustomTuning(defaultSettings(), draftFrom(standardTuning(guitar), 'guitar', 'Copy'))
    expect(result.ok && result.tuning!.id).toMatch(/.+/)
  })

  it('以目前參考音高驗證音高', () => {
    expect(validateStrings('violin', [55, 62, 69, 76], 440)).toBeNull()
  })
})

describe('draftFrom（複製為自訂調弦）', () => {
  it('複製內建調弦的弦且不共用陣列', () => {
    const builtIn = standardTuning(guitar)
    const draft = draftFrom(builtIn, 'guitar', 'Copy')
    draft.strings[0] = 30
    expect(builtIn.strings[0]).toBe(40)
  })
})

describe('renameCustomTuning', () => {
  it('重新命名自訂調弦', () => {
    const { settings } = createLowC()
    const result = renameCustomTuning(settings, 'c1', 'Baritone-ish')
    expect(result.ok && result.settings.customTunings[0]!.name).toBe('Baritone-ish')
  })

  it('不重新命名內建調弦，也不接受空名稱', () => {
    const { settings } = createLowC()
    expect(renameCustomTuning(settings, 'guitar.standard', 'X')).toEqual({ ok: false, error: { kind: 'notFound' } })
    expect(renameCustomTuning(settings, 'c1', '')).toEqual({ ok: false, error: { kind: 'nameRequired' } })
  })
})

describe('deleteCustomTuning', () => {
  it('刪除選取中的自訂調弦並改選 Standard', () => {
    const { settings } = createLowC()
    const result = deleteCustomTuning(settings, 'c1')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.settings.customTunings).toEqual([])
    expect(result.settings.selection).toEqual({ instrumentId: 'guitar', tuningId: 'guitar.standard' })
  })

  it('選取其他調弦時維持原選取', () => {
    const { settings } = createLowC()
    const other = { ...settings, selection: { instrumentId: 'guitar', tuningId: 'guitar.dropD' } }
    const result = deleteCustomTuning(other, 'c1')
    expect(result.ok && result.settings.selection.tuningId).toBe('guitar.dropD')
  })

  it('拒絕刪除內建調弦', () => {
    expect(deleteCustomTuning(defaultSettings(), 'guitar.standard')).toEqual({ ok: false, error: { kind: 'notFound' } })
  })
})

describe('tuningsFor', () => {
  it('先列內建，再列該樂器的自訂調弦', () => {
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

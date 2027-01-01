import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { createSettingsStore, type SettingsStore } from '../data/storage'
import { fakeTunerDeps } from '../test/audioDoubles'

async function renderEditor(store: SettingsStore = createSettingsStore(null)) {
  const user = userEvent.setup()
  render(<App store={store} languages={['en']} tunerDeps={fakeTunerDeps().deps} />)
  await user.click(screen.getByRole('radio', { name: 'Instrument' }))
  return { user, store }
}

const stringNames = () => within(screen.getByRole('group', { name: 'Strings' })).getAllByRole('button').slice(1).map((b) => b.textContent)
const tuningOptions = () =>
  within(screen.getByRole('combobox', { name: 'Tuning' }))
    .getAllByRole('option')
    .map((o) => o.textContent)

/** 從內建調弦複製出一個自訂調弦，並把第 1 條弦改成指定音。 */
async function createCustom(user: ReturnType<typeof userEvent.setup>, name: string, firstNote = 'C2') {
  await user.click(screen.getByRole('button', { name: 'Copy as custom' }))
  const nameField = screen.getByLabelText('Name')
  await user.clear(nameField)
  await user.type(nameField, name)
  const first = screen.getByLabelText('String 1')
  await user.clear(first)
  await user.type(first, firstNote)
  await user.click(screen.getByRole('button', { name: 'Save' }))
}

describe('自訂調弦編輯器', () => {
  afterEach(() => localStorage.clear())

  it('內建調弦只提供「複製為自訂調弦」，沒有重新命名與刪除', async () => {
    await renderEditor()
    expect(screen.getByRole('button', { name: 'Copy as custom' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rename' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
  })

  it('編輯器以目前調弦的音名預填各弦', async () => {
    const { user } = await renderEditor()
    await user.click(screen.getByRole('button', { name: 'Copy as custom' }))
    expect(screen.getByLabelText('Name')).toHaveValue('Standard')
    expect(['String 1', 'String 2', 'String 3', 'String 4', 'String 5', 'String 6'].map((l) => screen.getByLabelText(l))).toHaveLength(6)
    expect(screen.getByLabelText('String 1')).toHaveValue('E2')
    expect(screen.getByLabelText('String 6')).toHaveValue('E4')
  })

  it('把第 1 條弦改成 C2 存檔後，調弦清單出現該調弦且被選取', async () => {
    const { user, store } = await renderEditor(createSettingsStore())
    await createCustom(user, 'Low C')

    expect(tuningOptions()).toContain('Low C')
    expect(screen.getByRole('combobox', { name: 'Tuning' })).toHaveDisplayValue('Low C')
    expect(stringNames()).toEqual(['C2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    expect(store.load().customTunings[0]).toMatchObject({ name: 'Low C', strings: [36, 45, 50, 55, 59, 64] })
  })

  it('接受非遞增順序並維持輸入順序', async () => {
    const { user } = await renderEditor()
    await user.click(screen.getByRole('button', { name: 'Copy as custom' }))
    const notes = ['E4', 'A2', 'B3', 'D3', 'G3', 'E2']
    for (const [i, note] of notes.entries()) {
      const field = screen.getByLabelText(`String ${i + 1}`)
      await user.clear(field)
      await user.type(field, note)
    }
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(stringNames()).toEqual(notes)
  })

  it('音高超出 16-4200 Hz 時拒絕並顯示驗證訊息', async () => {
    const { user, store } = await renderEditor(createSettingsStore())
    await user.click(screen.getByRole('button', { name: 'Copy as custom' }))
    const field = screen.getByLabelText('String 2')
    await user.clear(field)
    await user.type(field, 'C9')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('alert')).toHaveTextContent('String 2: the pitch must be between 16 Hz and 4200 Hz.')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
    expect(store.load().customTunings).toEqual([])
  })

  it('音名無法解析時顯示格式錯誤', async () => {
    const { user } = await renderEditor()
    await user.click(screen.getByRole('button', { name: 'Copy as custom' }))
    const field = screen.getByLabelText('String 3')
    await user.clear(field)
    await user.type(field, 'H2')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent('String 3: enter a note such as E2 or C#3.')
  })

  it('名稱留空時顯示錯誤且不儲存', async () => {
    const { user } = await renderEditor()
    await user.click(screen.getByRole('button', { name: 'Copy as custom' }))
    await user.clear(screen.getByLabelText('Name'))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name.')
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
  })

  it('取消不會寫入任何資料', async () => {
    const { user, store } = await renderEditor(createSettingsStore())
    await user.click(screen.getByRole('button', { name: 'Copy as custom' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('heading', { name: 'Custom tuning' })).not.toBeInTheDocument()
    expect(store.load().customTunings).toEqual([])
  })

  it('以繁體中文顯示驗證訊息', async () => {
    const user = userEvent.setup()
    render(<App store={createSettingsStore(null)} languages={['zh-TW']} tunerDeps={fakeTunerDeps().deps} />)
    await user.click(screen.getByRole('radio', { name: '樂器' }))
    await user.click(screen.getByRole('button', { name: '複製為自訂調弦' }))
    await user.clear(screen.getByLabelText('名稱'))
    await user.click(screen.getByRole('button', { name: '儲存' }))
    expect(screen.getByRole('alert')).toHaveTextContent('請輸入名稱。')
  })
})

describe('自訂調弦的管理', () => {
  afterEach(() => localStorage.clear())

  it('可編輯既有的自訂調弦而不新增一筆', async () => {
    const { user, store } = await renderEditor(createSettingsStore())
    await createCustom(user, 'Low C')

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const field = screen.getByLabelText('String 1')
    await user.clear(field)
    await user.type(field, 'D2')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(stringNames()).toEqual(['D2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    expect(store.load().customTunings).toHaveLength(1)
  })

  it('可重新命名自訂調弦，空名稱會被拒絕', async () => {
    const { user, store } = await renderEditor(createSettingsStore())
    await createCustom(user, 'Low C')

    await user.click(screen.getByRole('button', { name: 'Rename' }))
    await user.clear(screen.getByLabelText('Name'))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name.')

    await user.type(screen.getByLabelText('Name'), 'Drop C')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(tuningOptions()).toContain('Drop C')
    expect(store.load().customTunings[0]!.name).toBe('Drop C')
  })

  it('刪除選取中的自訂調弦後改選 Standard', async () => {
    const { user, store } = await renderEditor(createSettingsStore())
    await createCustom(user, 'Low C')

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Delete the tuning “Low C”?')
    await within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }).click()

    expect(tuningOptions()).not.toContain('Low C')
    expect(screen.getByRole('combobox', { name: 'Tuning' })).toHaveValue('guitar.standard')
    expect(store.load().customTunings).toEqual([])
  })

  it('刪除確認可取消', async () => {
    const { user, store } = await renderEditor(createSettingsStore())
    await createCustom(user, 'Low C')
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(store.load().customTunings).toHaveLength(1)
  })

  it('自訂調弦在重新載入後仍可選取', async () => {
    const { user } = await renderEditor(createSettingsStore())
    await createCustom(user, 'Low C')
    cleanup()

    await renderEditor(createSettingsStore())
    expect(tuningOptions()).toContain('Low C')
    expect(screen.getByRole('combobox', { name: 'Tuning' })).toHaveDisplayValue('Low C')
    expect(stringNames()).toEqual(['C2', 'A2', 'D3', 'G3', 'B3', 'E4'])
  })

  it('自訂調弦只出現在所屬樂器', async () => {
    const { user } = await renderEditor(createSettingsStore())
    await createCustom(user, 'Low C')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Instrument' }), 'cello')
    expect(tuningOptions()).toEqual(['Standard'])
  })
})

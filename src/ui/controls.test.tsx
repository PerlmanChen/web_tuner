import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { createSettingsStore, SCHEMA_VERSION, type SettingsStore, STORAGE_KEY } from '../data/storage'
import { noteToHz } from '../dsp/note'
import { fakeTunerDeps } from '../test/audioDoubles'

function renderApp(store: SettingsStore = createSettingsStore(null), fake = fakeTunerDeps()) {
  const user = userEvent.setup()
  render(<App store={store} languages={['en']} tunerDeps={fake.deps} />)
  return { user, fake, store }
}

/** 預設是 Chromatic；多數案例要測的是樂器模式。 */
async function renderInInstrumentMode(...args: Parameters<typeof renderApp>) {
  const api = renderApp(...args)
  await api.user.click(screen.getByRole('radio', { name: 'Instrument' }))
  return api
}

const strings = () => within(screen.getByRole('group', { name: 'Strings' })).getAllByRole('button')
const stringNames = () => strings().map((b) => b.textContent)

async function listen(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Start' }))
}

describe('模式切換', () => {
  it('預設為 Chromatic 模式，不顯示樂器控制項，改以最近的音為基準', async () => {
    const { user, fake } = renderApp()
    expect(screen.getByRole('radio', { name: 'Chromatic' })).toBeChecked()
    expect(screen.queryByRole('group', { name: 'Strings' })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Tuning' })).not.toBeInTheDocument()

    await listen(user)
    fake.emit(fake.sine(330), 0)
    expect(await screen.findByText('E4')).toBeInTheDocument()
    expect(screen.queryByTestId('target')).not.toBeInTheDocument()
  })

  it('切到 Instrument 模式會顯示樂器控制項與弦清單', async () => {
    await renderInInstrumentMode()
    expect(screen.getByRole('radio', { name: 'Instrument' })).toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Instrument' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Strings' })).toBeInTheDocument()
  })

  it('Instrument 模式以目標弦為基準顯示偏差', async () => {
    const { user, fake } = await renderInInstrumentMode()
    await listen(user)
    for (let i = 0; i < 5; i++) fake.emit(fake.sine(noteToHz(50)), i * 16) // D3
    expect(await screen.findByTestId('target')).toHaveTextContent('Target D3')
  })
})

describe('樂器與調弦選單', () => {
  it('列出五種樂器', async () => {
    await renderInInstrumentMode()
    const names = within(screen.getByRole('combobox', { name: 'Instrument' }))
      .getAllByRole('option')
      .map((o) => o.textContent)
    expect(names).toEqual(['Violin', 'Viola', 'Cello', 'Guitar', 'Ukulele'])
  })

  it('選擇 Guitar 時提供五種調弦', async () => {
    await renderInInstrumentMode()
    const names = within(screen.getByRole('combobox', { name: 'Tuning' }))
      .getAllByRole('option')
      .map((o) => o.textContent)
    expect(names).toEqual(['Standard', 'Drop D', 'DADGAD', 'Open G', 'Half-step down'])
  })

  it('切換樂器會改選該樂器的 Standard 調弦並更新弦清單', async () => {
    const { user, store } = await renderInInstrumentMode(createSettingsStore())
    await user.selectOptions(screen.getByRole('combobox', { name: 'Instrument' }), 'cello')
    expect(stringNames()).toEqual(['Auto', 'C2', 'G2', 'D3', 'A3'])
    expect(store.load().selection).toEqual({ instrumentId: 'cello', tuningId: 'cello.standard' })
    localStorage.clear()
  })

  it('切換調弦會更新弦清單並在重新載入後保留', async () => {
    const store = createSettingsStore()
    const { user } = await renderInInstrumentMode(store)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tuning' }), 'guitar.dropD')
    expect(stringNames()).toEqual(['Auto', 'D2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    expect(store.load().selection.tuningId).toBe('guitar.dropD')
    cleanup()

    // 模式本身不持久化，重新載入後回到 Chromatic；樂器與調弦的選擇仍保留。
    await renderInInstrumentMode(createSettingsStore())
    expect(screen.getByRole('combobox', { name: 'Tuning' })).toHaveValue('guitar.dropD')
    expect(stringNames()).toEqual(['Auto', 'D2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    localStorage.clear()
  })

  it('舊版資料的自訂調弦不會出現，並改選該樂器的標準調弦', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: SCHEMA_VERSION,
        customTunings: [{ id: 'custom-1', name: 'Low C', instrumentId: 'guitar', strings: [36, 45, 50, 55, 59, 64], builtIn: false }],
        selection: { instrumentId: 'guitar', tuningId: 'custom-1' },
        refA4: 432,
        lang: null,
      }),
    )
    await renderInInstrumentMode(createSettingsStore())
    const tuning = screen.getByRole('combobox', { name: 'Tuning' })
    expect(tuning).toHaveValue('guitar.standard')
    expect(within(tuning).queryByRole('option', { name: 'Low C' })).not.toBeInTheDocument()
    expect(within(tuning).getAllByRole('group')).toHaveLength(1)
    expect(stringNames()).toEqual(['Auto', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    expect(screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })).toHaveValue(432)
    localStorage.clear()
  })

  it('烏克麗麗以 G4 C4 E4 A4 的順序顯示', async () => {
    const { user } = await renderInInstrumentMode()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Instrument' }), 'ukulele')
    expect(stringNames()).toEqual(['Auto', 'G4', 'C4', 'E4', 'A4'])
  })
})

describe('弦清單的自動與手動目標', () => {
  it('自動模式下標示偵測到的目標弦', async () => {
    const { user, fake } = await renderInInstrumentMode()
    await listen(user)
    for (let i = 0; i < 5; i++) fake.emit(fake.sine(noteToHz(50)), i * 16) // D3

    const d3 = await screen.findByRole('button', { name: 'Tune string D3' })
    expect(d3).toHaveAttribute('aria-current', 'true')
    expect(d3).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('手動選弦後不論哪條最近都以該弦為基準', async () => {
    const { user, fake } = await renderInInstrumentMode()
    await listen(user)
    await user.click(screen.getByRole('button', { name: 'Tune string E2' }))
    expect(screen.getByRole('button', { name: 'Tune string E2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'false')

    for (let i = 0; i < 5; i++) fake.emit(fake.sine(noteToHz(45)), i * 16) // A2 played
    expect(await screen.findByTestId('target')).toHaveTextContent('Target E2')
    expect(screen.getByTestId('note')).toHaveTextContent('A2')
    expect(screen.getByTestId('cents')).toHaveTextContent('+500 cents')
  })

  it('按 Auto 回到自動選弦', async () => {
    const { user, fake } = await renderInInstrumentMode()
    await listen(user)
    await user.click(screen.getByRole('button', { name: 'Tune string E2' }))
    await user.click(screen.getByRole('button', { name: 'Auto' }))

    for (let i = 0; i < 5; i++) fake.emit(fake.sine(noteToHz(45)), i * 16)
    expect(await screen.findByTestId('target')).toHaveTextContent('Target A2')
  })

  it('切換調弦會清除手動選弦', async () => {
    const { user } = await renderInInstrumentMode()
    await user.click(screen.getByRole('button', { name: 'Tune string E2' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tuning' }), 'guitar.dropD')
    expect(screen.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true')
  })
})

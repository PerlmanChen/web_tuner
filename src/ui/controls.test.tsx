import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { createSettingsStore, SCHEMA_VERSION, type SettingsStore, STORAGE_KEY } from '../data/storage'
import { noteToHz } from '../dsp/note'
import { goTo, selectInstrument } from '../test/appNav'
import { fakeTunerDeps } from '../test/audioDoubles'

function renderApp(store: SettingsStore = createSettingsStore(null), fake = fakeTunerDeps()) {
  const user = userEvent.setup()
  render(<App store={store} languages={['en']} tunerDeps={fake.deps} />)
  return { user, fake, store }
}

const strings = () => within(screen.getByRole('group', { name: 'Strings' })).getAllByRole('button')
const stringNames = () => strings().map((b) => b.textContent)

const instrumentSelect = () => screen.getByRole('combobox', { name: 'Instrument' })

async function listen(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Start' }))
}

describe('調音模式', () => {
  it('半音階', async () => {
    const { user, fake } = renderApp()
    // 只有樂器模式：沒有模式切換，偵測結果一律與目前樂器的弦比對
    expect(screen.queryByRole('radio', { name: 'Chromatic' })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Instrument' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Strings' })).toBeInTheDocument()

    await selectInstrument(user, 'guitar')
    await listen(user)
    for (let i = 0; i < 5; i++) fake.emit(fake.sine(330), i * 16)
    // E4 是吉他的第 6 弦，所以 330 Hz 以 E4 為基準，而不是半音階的最近音
    expect(await screen.findByTestId('note')).toHaveTextContent('E4')
    expect(screen.getByTestId('target')).toHaveTextContent('Target E4')
  })

  it('Instrument 模式以目標弦為基準顯示偏差', async () => {
    const { user, fake } = renderApp()
    await selectInstrument(user, 'guitar')
    await listen(user)
    for (let i = 0; i < 5; i++) fake.emit(fake.sine(noteToHz(50)), i * 16) // D3
    expect(await screen.findByTestId('target')).toHaveTextContent('Target D3')
  })
})

describe('樂器選單', () => {
  it('列出五種樂器', async () => {
    const { user } = renderApp()
    await goTo(user, 'Settings')
    const names = within(instrumentSelect())
      .getAllByRole('option')
      .map((o) => o.textContent)
    expect(names).toEqual(['Violin', 'Viola', 'Cello', 'Guitar', 'Ukulele'])
  })

  it('第一次開啟時預設為 Violin', async () => {
    localStorage.clear()
    const { user } = renderApp(createSettingsStore())
    expect(screen.getByTestId('instrument-summary')).toHaveTextContent('ViolinG3 D4 A4 E5')
    expect(stringNames()).toEqual(['Auto', 'G3', 'D4', 'A4', 'E5'])
    await goTo(user, 'Settings')
    expect(instrumentSelect()).toHaveValue('violin')
  })

  it('選擇 Guitar 時只有標準調弦，沒有調弦選單', async () => {
    const { user } = renderApp()
    await selectInstrument(user, 'guitar')
    expect(screen.queryByRole('combobox', { name: 'Tuning' })).not.toBeInTheDocument()
    expect(stringNames()).toEqual(['Auto', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
  })

  it('切換樂器會更新弦清單並在重新載入後保留', async () => {
    const { user, store } = renderApp(createSettingsStore())
    await selectInstrument(user, 'cello')
    expect(stringNames()).toEqual(['Auto', 'C2', 'G2', 'D3', 'A3'])
    expect(store.load().instrumentId).toBe('cello')
    cleanup()

    renderApp(createSettingsStore())
    expect(screen.getByTestId('instrument-summary')).toHaveTextContent('CelloC2 G2 D3 A3')
    expect(stringNames()).toEqual(['Auto', 'C2', 'G2', 'D3', 'A3'])
    localStorage.clear()
  })

  it('變更樂器後回到調音', async () => {
    const { user } = renderApp()
    await user.click(screen.getByTestId('instrument-summary'))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Settings')
    await user.selectOptions(instrumentSelect(), 'cello')
    await goTo(user, 'Tuner')
    expect(screen.getByTestId('instrument-summary')).toHaveTextContent('CelloC2 G2 D3 A3')
    expect(stringNames()).toEqual(['Auto', 'C2', 'G2', 'D3', 'A3'])
  })

  it('舊版資料的替代調弦退回標準調弦，參考音高照常套用', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: SCHEMA_VERSION,
        customTunings: [],
        selection: { instrumentId: 'guitar', tuningId: 'guitar.dropD' },
        refA4: 432,
        lang: null,
      }),
    )
    const { user } = renderApp(createSettingsStore())
    expect(screen.queryByRole('combobox', { name: 'Tuning' })).not.toBeInTheDocument()
    expect(stringNames()).toEqual(['Auto', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    await goTo(user, 'Settings')
    expect(screen.queryByRole('combobox', { name: 'Tuning' })).not.toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })).toHaveValue(432)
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
    const { user } = renderApp(createSettingsStore())
    expect(stringNames()).toEqual(['Auto', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'])
    await goTo(user, 'Settings')
    expect(screen.queryByRole('option', { name: 'Low C' })).not.toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })).toHaveValue(432)
    localStorage.clear()
  })

  it('烏克麗麗以 G4 C4 E4 A4 的順序顯示', async () => {
    const { user } = renderApp()
    await selectInstrument(user, 'ukulele')
    expect(stringNames()).toEqual(['Auto', 'G4', 'C4', 'E4', 'A4'])
  })
})

describe('弦清單的自動與手動目標', () => {
  it('自動模式下標示偵測到的目標弦', async () => {
    const { user, fake } = renderApp()
    await selectInstrument(user, 'guitar')
    await listen(user)
    for (let i = 0; i < 5; i++) fake.emit(fake.sine(noteToHz(50)), i * 16) // D3

    const d3 = await screen.findByRole('button', { name: 'Tune string D3' })
    expect(d3).toHaveAttribute('aria-current', 'true')
    expect(d3).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('手動選弦後不論哪條最近都以該弦為基準', async () => {
    const { user, fake } = renderApp()
    await selectInstrument(user, 'guitar')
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
    const { user, fake } = renderApp()
    await selectInstrument(user, 'guitar')
    await listen(user)
    await user.click(screen.getByRole('button', { name: 'Tune string E2' }))
    await user.click(screen.getByRole('button', { name: 'Auto' }))

    for (let i = 0; i < 5; i++) fake.emit(fake.sine(noteToHz(45)), i * 16)
    expect(await screen.findByTestId('target')).toHaveTextContent('Target A2')
  })

  it('切換樂器會清除手動選弦', async () => {
    const { user } = renderApp()
    await selectInstrument(user, 'guitar')
    await user.click(screen.getByRole('button', { name: 'Tune string E2' }))
    await selectInstrument(user, 'cello')
    expect(screen.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true')
  })
})

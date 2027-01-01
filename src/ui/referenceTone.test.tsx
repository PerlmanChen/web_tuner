import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { createSettingsStore, type SettingsStore } from '../data/storage'
import { fakeTunerDeps } from '../test/audioDoubles'

function renderApp(store: SettingsStore = createSettingsStore(null)) {
  const user = userEvent.setup()
  const fake = fakeTunerDeps()
  render(<App store={store} languages={['en']} tunerDeps={fake.deps} toneDeps={fake.deps} />)
  return { user, fake, store }
}

const lastOscillator = (fake: ReturnType<typeof fakeTunerDeps>) => fake.oscillators.at(-1)!
const lastGain = (fake: ReturnType<typeof fakeTunerDeps>) => fake.gains.at(-1)!

describe('參考音', () => {
  afterEach(() => localStorage.clear())

  it('預設播放目前參考音高下的 A4', async () => {
    const { user, fake } = renderApp()
    expect(screen.getByTestId('tone-hz')).toHaveTextContent('A4 · 440.0 Hz')

    await user.click(screen.getByRole('button', { name: 'Play' }))
    expect(fake.oscillators).toHaveLength(1)
    expect(lastOscillator(fake).type).toBe('sine')
    expect(lastOscillator(fake).frequency.events.at(-1)).toEqual(['set', 440, 1])
  })

  it('可選擇任意音，與所選樂器無關', async () => {
    const { user, fake } = renderApp()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Note' }), 'C#')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Octave' }), '3')
    expect(screen.getByTestId('tone-hz')).toHaveTextContent('C#3 · 138.6 Hz')

    await user.click(screen.getByRole('button', { name: 'Play' }))
    const [, hz] = lastOscillator(fake).frequency.events.at(-1)!
    expect(hz).toBeCloseTo(138.59, 1)
  })

  it('開始與停止都使用 gain ramp', async () => {
    const { user, fake } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Play' }))
    expect(lastGain(fake).gain.events).toEqual([
      ['set', 0, 1],
      ['ramp', 0.3, 1.02],
    ])

    await user.click(screen.getByRole('button', { name: 'Stop tone' }))
    expect(lastGain(fake).gain.events.at(-1)).toEqual(['ramp', 0, 1.02])
    expect(lastOscillator(fake).stop).toHaveBeenCalledWith(1.02)
  })

  it('播放時暫停偵測，停止後恢復', async () => {
    const { user, fake } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Start' }))
    fake.emit(fake.sine(440), 0)
    expect(await screen.findByText('A4')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Play' }))
    expect(fake.loop.suspended).toBe(true)
    expect(screen.getByTestId('note')).toHaveTextContent('–')
    expect(screen.getByText('Detection is paused while the tone plays.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Stop tone' }))
    lastOscillator(fake).onended!()
    expect(fake.loop.suspended).toBe(false)
  })

  it('播放中改變音名會直接改頻率', async () => {
    const { user, fake } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Play' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Note' }), 'E')
    expect(fake.oscillators).toHaveLength(1)
    const [, hz] = lastOscillator(fake).frequency.events.at(-1)!
    expect(hz).toBeCloseTo(329.63, 1)
  })
})

describe('參考音高設定', () => {
  afterEach(() => localStorage.clear())

  it('預設 440 Hz，可設為 432 Hz 並同時套用到偵測與參考音', async () => {
    const { user, fake, store } = renderApp(createSettingsStore())
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    expect(field).toHaveValue(440)

    await user.clear(field)
    await user.type(field, '432')
    await user.tab()

    expect(store.load().refA4).toBe(432)
    expect(screen.getByTestId('tone-hz')).toHaveTextContent('A4 · 432.0 Hz')

    await user.click(screen.getByRole('button', { name: 'Start' }))
    fake.emit(fake.sine(432), 0)
    expect(await screen.findByText('A4')).toBeInTheDocument()
    expect(screen.getByTestId('cents')).toHaveTextContent('0 cents')
  })

  it('以 1 Hz 為步進、限制在 415-466', () => {
    renderApp()
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    expect(field).toHaveAttribute('step', '1')
    expect(field).toHaveAttribute('min', '415')
    expect(field).toHaveAttribute('max', '466')
  })

  it('輸入 400 Hz 會被夾到 415 Hz 並告知使用者', async () => {
    const { user, store } = renderApp(createSettingsStore())
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.clear(field)
    await user.type(field, '400')
    await user.tab()

    expect(field).toHaveValue(415)
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The reference pitch must be between 415 and 466 Hz. It was set to 415 Hz.',
    )
    expect(store.load().refA4).toBe(415)
  })

  it('超過上限會被夾到 466 Hz', async () => {
    const { user } = renderApp()
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.clear(field)
    await user.type(field, '500{Enter}')
    expect(field).toHaveValue(466)
  })

  it('空白或非數字輸入會還原成目前值', async () => {
    const { user } = renderApp()
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.clear(field)
    await user.tab()
    expect(field).toHaveValue(440)
  })

  it('按 Reset 會回到 440 Hz', async () => {
    const { user, store } = renderApp(createSettingsStore())
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.clear(field)
    await user.type(field, '432')
    await user.tab()
    expect(store.load().refA4).toBe(432)

    await user.click(screen.getByRole('button', { name: 'Reset' }))
    expect(field).toHaveValue(440)
    expect(store.load().refA4).toBe(440)
    expect(screen.getByTestId('tone-hz')).toHaveTextContent('440.0 Hz')
  })

  it('重新載入後保留參考音高', async () => {
    const { user } = renderApp(createSettingsStore())
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.clear(field)
    await user.type(field, '442{Enter}')
    expect(createSettingsStore().load().refA4).toBe(442)
  })
})

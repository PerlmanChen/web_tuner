import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { createSettingsStore, type SettingsStore } from '../data/storage'
import { goTo } from '../test/appNav'
import { fakeTunerDeps } from '../test/audioDoubles'

/** 參考音高在設定頁面。 */
async function renderApp(store: SettingsStore = createSettingsStore(null)) {
  const user = userEvent.setup()
  const fake = fakeTunerDeps()
  render(<App store={store} languages={['en']} tunerDeps={fake.deps} />)
  await goTo(user, 'Settings')
  return { user, fake, store }
}

describe('參考音高設定', () => {
  afterEach(() => localStorage.clear())

  it('按下 Reset 時不會先讓輸入框失去焦點', async () => {
    const { user } = await renderApp()
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.click(field)
    const notPrevented = fireEvent.mouseDown(screen.getByRole('button', { name: 'Reset' }))
    expect(notPrevented).toBe(false)
    expect(field).toHaveFocus()
  })

  it('預設 440 Hz，可設為 432 Hz 並套用到偵測', async () => {
    const { user, fake, store } = await renderApp(createSettingsStore())
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    expect(field).toHaveValue(440)

    await user.clear(field)
    await user.type(field, '432')
    await user.tab()

    expect(store.load().refA4).toBe(432)

    await goTo(user, 'Tuner')
    await user.click(screen.getByRole('button', { name: 'Start' }))
    fake.emit(fake.sine(432), 0)
    expect(await screen.findByText('A4')).toBeInTheDocument()
    expect(screen.getByTestId('cents')).toHaveTextContent('0 cents')
  })

  it('以 1 Hz 為步進、限制在 415-466', async () => {
    await renderApp()
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    expect(field).toHaveAttribute('step', '1')
    expect(field).toHaveAttribute('min', '415')
    expect(field).toHaveAttribute('max', '466')
  })

  it('輸入 400 Hz 會被夾到 415 Hz 並告知使用者', async () => {
    const { user, store } = await renderApp(createSettingsStore())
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
    const { user } = await renderApp()
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.clear(field)
    await user.type(field, '500{Enter}')
    expect(field).toHaveValue(466)
  })

  it('空白或非數字輸入會還原成目前值', async () => {
    const { user } = await renderApp()
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.clear(field)
    await user.tab()
    expect(field).toHaveValue(440)
  })

  it('按 Reset 會回到 440 Hz', async () => {
    const { user, store } = await renderApp(createSettingsStore())
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.clear(field)
    await user.type(field, '432')
    await user.tab()
    expect(store.load().refA4).toBe(432)

    await user.click(screen.getByRole('button', { name: 'Reset' }))
    expect(field).toHaveValue(440)
    expect(store.load().refA4).toBe(440)
  })

  it('重新載入後保留參考音高', async () => {
    const { user } = await renderApp(createSettingsStore())
    const field = screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await user.clear(field)
    await user.type(field, '442{Enter}')
    expect(createSettingsStore().load().refA4).toBe(442)
  })
})

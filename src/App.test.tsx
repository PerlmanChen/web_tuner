import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { createSettingsStore, STORAGE_KEY } from './data/storage'
import { fakeTunerDeps } from './test/audioDoubles'

const domError = (name: string) => Object.assign(new Error(name), { name })

function renderApp(fake = fakeTunerDeps(), languages: readonly string[] = ['en']) {
  const user = userEvent.setup()
  const utils = render(<App store={createSettingsStore(null)} languages={languages} tunerDeps={fake.deps} />)
  return { ...utils, user, fake }
}

describe('App shell', () => {
  it('renders the title and an idle Start control', () => {
    renderApp()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tuner')
    expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled()
    expect(screen.getByText('Press Start, then play a note')).toBeInTheDocument()
  })

  it('does not request the microphone until the user acts', () => {
    const { fake } = renderApp()
    expect(fake.deps.getAudioContext).not.toHaveBeenCalled()
    expect(fake.deps.openMic).not.toHaveBeenCalled()
  })

  it('starts listening after Start and permission grant, then stops', async () => {
    const { user, fake } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Start' }))

    expect(fake.deps.getAudioContext).toHaveBeenCalledTimes(1)
    expect(fake.deps.openMic).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Stop' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Play a note')).toBeInTheDocument()

    act(() => fake.emit(fake.sine(440), 0))
    expect(screen.getByText('Listening')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Stop' }))
    expect(fake.loop.stop).toHaveBeenCalled()
    expect(fake.mic.stop).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()
  })

  it('shows a localized permission error with retry', async () => {
    const fake = fakeTunerDeps({ openMicError: domError('NotAllowedError') })
    const { user } = renderApp(fake)
    await user.click(screen.getByRole('button', { name: 'Start' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Microphone access is required')
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()

    fake.deps.openMic.mockResolvedValueOnce(fake.mic as never)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument()
  })

  it('shows the permission error in Traditional Chinese', async () => {
    const fake = fakeTunerDeps({ openMicError: domError('NotAllowedError') })
    const { user } = renderApp(fake, ['zh-TW'])
    await user.click(screen.getByRole('button', { name: '開始' }))
    expect(screen.getByRole('alert')).toHaveTextContent('需要麥克風權限')
  })

  it('does not enter the listening state without a microphone', async () => {
    const fake = fakeTunerDeps({ openMicError: domError('NotFoundError') })
    const { user } = renderApp(fake)
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByRole('alert')).toHaveTextContent('No microphone was found')
    expect(screen.queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument()
    expect(fake.deps.startFrameLoop).not.toHaveBeenCalled()
  })

  it('reports unsupported browsers when Web Audio is missing', async () => {
    const fake = fakeTunerDeps({ contextError: new Error('Web Audio is not supported') })
    const { user } = renderApp(fake)
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByRole('alert')).toHaveTextContent('does not support microphone input')
  })

  it('warns when saved settings are corrupt or storage is unavailable', () => {
    localStorage.setItem(STORAGE_KEY, '{broken')
    const { unmount } = render(<App languages={['en']} tunerDeps={fakeTunerDeps().deps} />)
    expect(screen.getByText(/Saved settings could not be read/)).toBeInTheDocument()
    unmount()
    localStorage.clear()

    render(<App store={createSettingsStore(null)} languages={['en']} tunerDeps={fakeTunerDeps().deps} />)
    expect(screen.getByText(/Settings cannot be saved on this device/)).toBeInTheDocument()
  })

  it('releases the microphone on unmount', async () => {
    const { user, fake, unmount } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Start' }))
    unmount()
    expect(fake.mic.stop).toHaveBeenCalled()
  })
})

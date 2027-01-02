import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { createSettingsStore } from '../data/storage'
import { goTo, openMenu } from '../test/appNav'
import { fakeTunerDeps } from '../test/audioDoubles'
import { useNavigation } from './nav/navigation'

function renderApp(fake = fakeTunerDeps()) {
  const user = userEvent.setup()
  render(<App store={createSettingsStore(null)} languages={['en']} tunerDeps={fake.deps} />)
  return { user, fake }
}

const menuButton = () => screen.getByRole('button', { name: 'Open menu' })
const heading = () => screen.getByRole('heading', { level: 1 })
const itemNames = (dialog: HTMLElement) =>
  within(within(dialog).getByRole('navigation')).getAllByRole('button').map((b) => b.textContent)

describe('選單項目', () => {
  it('項目依序為調音、節拍器、音階、和弦、設定', async () => {
    const { user } = renderApp()
    const dialog = await openMenu(user)
    expect(itemNames(dialog)).toEqual(['Tuner', 'Metronome', 'Scales', 'Chords', 'Settings'])
  })

  it('任何項目都不包含 › 或箭頭', async () => {
    const { user } = renderApp()
    const dialog = await openMenu(user)
    const nav = within(dialog).getByRole('navigation')
    expect(nav.textContent).not.toMatch(/[›>→]/)
    // 每個項目只有一個圖示（功能圖示），沒有額外的箭頭圖示
    for (const item of within(nav).getAllByRole('button')) expect(item.querySelectorAll('svg')).toHaveLength(1)
  })

  it('載入時顯示調音頁面，且不移動焦點', () => {
    renderApp()
    expect(heading()).toHaveTextContent('Tuner')
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()
    expect(document.activeElement).toBe(document.body)
  })
})

describe('小螢幕全頁選單', () => {
  it('點按 ☰ 開啟 modal 選單，背後的頁面對輔助技術隱藏', async () => {
    const { user } = renderApp()
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
    const dialog = await openMenu(user)
    expect(dialog.className).toContain('h-dvh')
    expect(within(dialog).getByRole('heading', { name: 'Menu' })).toBeInTheDocument()
    // Radix 把背景標成 aria-hidden，所以背後的控制項查不到
    expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument()
  })

  it('選擇項目後選單關閉並切換頁面，左上角再次出現 ☰', async () => {
    const { user } = renderApp()
    await goTo(user, 'Settings')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(heading()).toHaveTextContent('Settings')
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
  })

  it('每個頁面的左上角都有 ☰', async () => {
    const { user } = renderApp()
    for (const [item, title] of [
      ['Metronome', 'Metronome'],
      ['Scales', 'Scales'],
      ['Chords', 'Chords'],
      ['Settings', 'Settings'],
      ['Tuner', 'Tuner'],
    ] as const) {
      await goTo(user, item)
      expect(heading()).toHaveTextContent(title)
      const header = heading().closest('header')!
      expect(within(header).getAllByRole('button')[0]).toHaveAccessibleName('Open menu')
    }
  })

  it('按關閉按鈕只關閉選單，頁面不變', async () => {
    const { user } = renderApp()
    await goTo(user, 'Chords')
    const dialog = await openMenu(user)
    await user.click(within(dialog).getByRole('button', { name: 'Close menu' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(heading()).toHaveTextContent('Chords')
    expect(menuButton()).toHaveFocus()
  })
})

describe('目前功能標示', () => {
  it('開啟選單時目前功能帶 aria-current、外框並取得焦點', async () => {
    const { user } = renderApp()
    await goTo(user, 'Settings')
    const dialog = await openMenu(user)
    const settings = within(dialog).getByRole('button', { name: 'Settings' })
    expect(settings).toHaveAttribute('aria-current', 'page')
    expect(settings.className).toContain('border-primary')
    await waitFor(() => expect(settings).toHaveFocus())
    const others = within(dialog).getAllByRole('button').filter((b) => b !== settings)
    for (const other of others) expect(other).not.toHaveAttribute('aria-current')
  })

  it('切換後標示跟著移動', async () => {
    const { user } = renderApp()
    await goTo(user, 'Chords')
    const dialog = await openMenu(user)
    expect(within(dialog).getByRole('button', { name: 'Chords' })).toHaveAttribute('aria-current', 'page')
    expect(within(dialog).getByRole('button', { name: 'Tuner' })).not.toHaveAttribute('aria-current')
  })
})

describe('即將推出頁面', () => {
  it.each(['Metronome', 'Scales', 'Chords'])('%s 只有標題與「即將推出」說明', async (item) => {
    const { user } = renderApp()
    await goTo(user, item)
    expect(heading()).toHaveTextContent(item)
    expect(screen.getByTestId('coming-soon')).toHaveTextContent('Coming soon')
    // 除了 ☰ 之外沒有其他控制項
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Open menu'])
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
  })
})

describe('設定頁面', () => {
  it('有樂器選單、參考音高控制與語言切換', async () => {
    const { user } = renderApp()
    await goTo(user, 'Settings')
    expect(screen.getByRole('combobox', { name: 'Instrument' })).toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Language' })).toBeInTheDocument()
  })

  it('點按樂器摘要會切換到設定頁面，選單的設定項目被標示', async () => {
    const { user } = renderApp()
    await user.click(screen.getByTestId('instrument-summary'))
    expect(heading()).toHaveTextContent('Settings')
    await waitFor(() => expect(heading()).toHaveFocus())
    const dialog = await openMenu(user)
    expect(within(dialog).getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('選單的鍵盤與焦點', () => {
  it('Esc 關閉選單，焦點回到 ☰，頁面不變', async () => {
    const { user } = renderApp()
    await openMenu(user)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(menuButton()).toHaveFocus()
    expect(heading()).toHaveTextContent('Tuner')
  })

  it('在最後一個元素按 Tab 會回到選單內第一個元素', async () => {
    const { user } = renderApp()
    const dialog = await openMenu(user)
    const settings = within(dialog).getByRole('button', { name: 'Settings' })
    settings.focus()
    await user.tab()
    expect(within(dialog).getByRole('button', { name: 'Close menu' })).toHaveFocus()
    await user.tab({ shift: true })
    expect(settings).toHaveFocus()
  })

  it('從選單選擇項目後焦點落在新頁面的標題', async () => {
    const { user } = renderApp()
    await goTo(user, 'Scales')
    expect(heading()).toHaveFocus()
    expect(heading()).toHaveTextContent('Scales')
  })

  it('選擇目前所在的項目後焦點落在頁面標題', async () => {
    const { user } = renderApp()
    await goTo(user, 'Tuner')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(heading()).toHaveFocus()
    expect(heading()).toHaveTextContent('Tuner')
  })
})

describe('離開調音頁面時停止聆聽', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('聆聽中切換頁面會停止麥克風並釋放 wake lock', async () => {
    const sentinel = { released: false, release: vi.fn(async () => undefined) }
    vi.stubGlobal('navigator', { ...navigator, wakeLock: { request: vi.fn(async () => sentinel) } })
    const fake = fakeTunerDeps()
    const { user } = renderApp(fake)
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(await screen.findByRole('button', { name: 'Stop' })).toBeInTheDocument()
    await waitFor(() => expect(navigator.wakeLock.request).toHaveBeenCalled())

    await goTo(user, 'Settings')
    expect(fake.loop.stop).toHaveBeenCalled()
    expect(fake.mic.stop).toHaveBeenCalled()
    expect(sentinel.release).toHaveBeenCalled()
  })

  it('回到調音頁面時是未聆聽狀態，需要再按開始', async () => {
    const fake = fakeTunerDeps()
    const { user } = renderApp(fake)
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(await screen.findByRole('button', { name: 'Stop' })).toBeInTheDocument()

    await goTo(user, 'Settings')
    await goTo(user, 'Tuner')
    expect(screen.getByRole('button', { name: 'Start' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Press Start, then play a note')).toBeInTheDocument()
    expect(fake.deps.openMic).toHaveBeenCalledTimes(1)
  })
})

describe('useNavigation', () => {
  it('在 AppShell 之外使用會丟出錯誤', () => {
    function Probe() {
      useNavigation()
      return null
    }
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Probe />)).toThrow('useNavigation must be used within AppShell.')
    vi.restoreAllMocks()
  })
})

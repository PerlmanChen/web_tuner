import { cleanup, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { createSettingsStore } from '../data/storage'
import { openMenu } from '../test/appNav'
import { fakeTunerDeps } from '../test/audioDoubles'
import { setViewportWidth } from '../test/viewport'
import { useMediaQuery, WIDE_QUERY } from './useMediaQuery'

function renderApp(fake = fakeTunerDeps(), store = createSettingsStore(null)) {
  const user = userEvent.setup()
  const { container } = render(<App store={store} languages={['en']} tunerDeps={fake.deps} />)
  return { user, fake, container, store }
}

const sideNav = () => within(screen.getByTestId('sidebar')).getByRole('navigation', { name: 'Menu' })
const heading = () => screen.getByRole('heading', { level: 1 })

describe('桌機 side menu', () => {
  it('≥ 900 px 時固定顯示 260 px 的 side menu，不顯示 ☰ 也不是 dialog', () => {
    setViewportWidth(1280)
    const { container } = renderApp()
    expect(within(sideNav()).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Tuner',
      'Metronome',
      'Scales',
      'Chords',
      'Settings',
    ])
    expect(screen.queryByRole('button', { name: 'Open menu' })).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--sidebar-width')).toBe('260px')
    expect(heading()).toHaveTextContent('Tuner')
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()
  })

  it('點選項目只切換右側內容，side menu 保持顯示並標示目前功能', async () => {
    setViewportWidth(1280)
    const { user } = renderApp()
    await user.click(within(sideNav()).getByRole('button', { name: 'Settings' }))
    expect(heading()).toHaveTextContent('Settings')
    await waitFor(() => expect(heading()).toHaveFocus())
    const settings = within(sideNav()).getByRole('button', { name: 'Settings' })
    expect(settings).toHaveAttribute('aria-current', 'page')
    expect(settings).toHaveAttribute('data-active', 'true')
    // 不只靠顏色：左側 3 px 指示條
    expect(settings.className).toContain('data-[active=true]:shadow-[inset_3px_0_0_var(--accent)]')
    expect(within(sideNav()).getByRole('button', { name: 'Tuner' })).not.toHaveAttribute('aria-current')
  })

  it('全頁選單開啟時跨越斷點，選單關閉並改為 side menu，頁面不變', async () => {
    const { user } = renderApp()
    await user.click(screen.getByTestId('instrument-summary'))
    await openMenu(user)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    setViewportWidth(1024)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sideNav()).toBeInTheDocument()
    expect(heading()).toHaveTextContent('Settings')

    // 回到小螢幕時不會重新開啟選單
    setViewportWidth(360)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open menu' })).toBeInTheDocument()
  })

  it('跨越斷點時調音頁面不會重新掛載，聆聽不中斷', async () => {
    const fake = fakeTunerDeps()
    const { user } = renderApp(fake)
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(await screen.findByRole('button', { name: 'Stop' })).toBeInTheDocument()

    setViewportWidth(1280)
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument()
    expect(fake.loop.stop).not.toHaveBeenCalled()
    expect(fake.deps.openMic).toHaveBeenCalledTimes(1)
  })
})

describe('side menu 收合', () => {
  afterEach(() => localStorage.clear())

  it('按收合按鈕後只剩圖示，項目仍保有 accessible name', async () => {
    setViewportWidth(1280)
    const { user } = renderApp()
    const sidebar = screen.getByTestId('sidebar')
    const toggle = screen.getByRole('button', { name: 'Collapse menu' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(sidebar).toHaveAttribute('data-state', 'expanded')

    await user.click(toggle)
    expect(sidebar).toHaveAttribute('data-state', 'collapsed')
    expect(sidebar).toHaveAttribute('data-collapsible', 'icon')
    const expand = screen.getByRole('button', { name: 'Expand menu' })
    expect(expand).toHaveAttribute('aria-expanded', 'false')
    const settings = within(sideNav()).getByRole('button', { name: 'Settings' })
    expect(settings.querySelector('span')!.className).toContain('group-data-[collapsible=icon]:sr-only')
  })

  it('收合時滑鼠停在圖示上顯示項目名稱，展開時不顯示', async () => {
    setViewportWidth(1280)
    const { user } = renderApp()
    await user.hover(within(sideNav()).getByRole('button', { name: 'Settings' }))
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    await user.unhover(within(sideNav()).getByRole('button', { name: 'Settings' }))

    await user.click(screen.getByRole('button', { name: 'Collapse menu' }))
    await user.hover(within(sideNav()).getByRole('button', { name: 'Settings' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Settings')
  })

  it('展開後恢復顯示文字', async () => {
    setViewportWidth(1280)
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Collapse menu' }))
    await user.click(screen.getByRole('button', { name: 'Expand menu' }))
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-state', 'expanded')
    expect(screen.getByRole('button', { name: 'Collapse menu' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('收合狀態存入設定，重新載入後維持', async () => {
    setViewportWidth(1280)
    const { user } = renderApp(fakeTunerDeps(), createSettingsStore())
    await user.click(screen.getByRole('button', { name: 'Collapse menu' }))
    expect(createSettingsStore().load().navCollapsed).toBe(true)
    cleanup()

    renderApp(fakeTunerDeps(), createSettingsStore())
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-state', 'collapsed')
    expect(screen.getByRole('button', { name: 'Expand menu' })).toBeInTheDocument()
  })
})

describe('useMediaQuery', () => {
  it('隨 media query 變化更新', () => {
    const { result } = renderHook(() => useMediaQuery(WIDE_QUERY))
    expect(result.current).toBe(false)
    setViewportWidth(900)
    expect(result.current).toBe(true)
  })

  it('瀏覽器不支援 matchMedia 時視為不成立', () => {
    const original = globalThis.matchMedia
    // @ts-expect-error 模擬沒有 matchMedia 的環境
    delete globalThis.matchMedia
    try {
      const { result, unmount } = renderHook(() => useMediaQuery(WIDE_QUERY))
      expect(result.current).toBe(false)
      unmount()
    } finally {
      globalThis.matchMedia = original
    }
  })
})

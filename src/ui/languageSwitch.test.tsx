import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { createSettingsStore, type SettingsStore } from '../data/storage'
import { goTo, openMenu } from '../test/appNav'
import { fakeTunerDeps } from '../test/audioDoubles'

function renderApp(languages: readonly string[] = ['en'], store: SettingsStore = createSettingsStore(null)) {
  const user = userEvent.setup()
  render(<App store={store} languages={languages} tunerDeps={fakeTunerDeps().deps} />)
  return { user, store }
}

/** 語言切換在設定頁面。 */
async function renderSettings(...args: Parameters<typeof renderApp>) {
  const api = renderApp(...args)
  await goTo(api.user, args[0]?.[0] === 'zh-TW' ? '設定' : 'Settings', args[0]?.[0] === 'zh-TW' ? '開啟選單' : 'Open menu')
  return api
}

const langSelect = () => screen.getByRole('combobox', { name: /Language|語言/ })

describe('語言切換', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.lang = ''
  })

  it('列出 English 與繁體中文', async () => {
    await renderSettings()
    expect([...langSelect().querySelectorAll('option')].map((o) => o.textContent)).toEqual(['English', '繁體中文'])
  })

  it('切換後所有文字立即變更，不需重新載入', async () => {
    const { user } = await renderSettings()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Settings')

    await user.selectOptions(langSelect(), 'zh-Hant')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('設定')
    expect(screen.getByRole('combobox', { name: '樂器' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重設' })).toBeInTheDocument()

    await goTo(user, '調音', '開啟選單')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('調音器')
    expect(screen.getByRole('button', { name: '開始' })).toBeInTheDocument()
  })

  it('選單與頁面翻譯', async () => {
    const { user } = await renderSettings()
    await user.selectOptions(langSelect(), 'zh-Hant')
    const dialog = await openMenu(user, '開啟選單')
    expect(within(dialog).getAllByRole('button').map((b) => b.textContent)).toEqual([
      '',
      '調音',
      '節拍器',
      '音階',
      '和弦',
      '設定',
    ])
    expect(within(dialog).getByRole('button', { name: '關閉選單' })).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: '節拍器' }))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('節拍器')
    expect(screen.getByTestId('coming-soon')).toHaveTextContent('即將推出')
  })

  it('同步更新 <html lang>', async () => {
    const { user } = await renderSettings()
    expect(document.documentElement.lang).toBe('en')
    await user.selectOptions(langSelect(), 'zh-Hant')
    expect(document.documentElement.lang).toBe('zh-Hant')
  })

  it('選擇會在重新載入後保留', async () => {
    const { user } = await renderSettings(['en'], createSettingsStore())
    await user.selectOptions(langSelect(), 'zh-Hant')
    expect(createSettingsStore().load().lang).toBe('zh-Hant')
    cleanup()

    renderApp(['en'], createSettingsStore())
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('調音器')
    expect(document.documentElement.lang).toBe('zh-Hant')
  })

  it('可從繁體中文切回英文', async () => {
    const { user } = await renderSettings(['zh-TW'])
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('設定')
    await user.selectOptions(langSelect(), 'en')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Settings')
    expect(document.documentElement.lang).toBe('en')
  })

  it('調音頁面沒有語言切換', () => {
    renderApp()
    expect(screen.queryByRole('combobox', { name: 'Language' })).not.toBeInTheDocument()
  })
})

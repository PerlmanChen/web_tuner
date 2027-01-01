import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { createSettingsStore, type SettingsStore } from '../data/storage'
import { fakeTunerDeps } from '../test/audioDoubles'

function renderApp(languages: readonly string[] = ['en'], store: SettingsStore = createSettingsStore(null)) {
  const user = userEvent.setup()
  render(<App store={store} languages={languages} tunerDeps={fakeTunerDeps().deps} />)
  return { user, store }
}

const langSelect = () => screen.getByRole('combobox', { name: /Language|語言/ })

describe('語言切換', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.lang = ''
  })

  it('列出 English 與繁體中文', () => {
    renderApp()
    expect([...langSelect().querySelectorAll('option')].map((o) => o.textContent)).toEqual(['English', '繁體中文'])
  })

  it('切換後所有文字立即變更，不需重新載入', async () => {
    const { user } = renderApp()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tuner')

    await user.selectOptions(langSelect(), 'zh-Hant')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('調音器')
    expect(screen.getByRole('button', { name: '開始' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '半音階' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重設' })).toBeInTheDocument()
  })

  it('同步更新 <html lang>', async () => {
    const { user } = renderApp()
    expect(document.documentElement.lang).toBe('en')
    await user.selectOptions(langSelect(), 'zh-Hant')
    expect(document.documentElement.lang).toBe('zh-Hant')
  })

  it('選擇會在重新載入後保留', async () => {
    const { user } = renderApp(['en'], createSettingsStore())
    await user.selectOptions(langSelect(), 'zh-Hant')
    expect(createSettingsStore().load().lang).toBe('zh-Hant')
    cleanup()

    renderApp(['en'], createSettingsStore())
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('調音器')
    expect(document.documentElement.lang).toBe('zh-Hant')
  })

  it('可從繁體中文切回英文', async () => {
    const { user } = renderApp(['zh-TW'])
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('調音器')
    await user.selectOptions(langSelect(), 'en')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tuner')
    expect(document.documentElement.lang).toBe('en')
  })

  it('不翻譯自訂調弦名稱', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('radio', { name: 'Instrument' }))
    await user.click(screen.getByRole('button', { name: 'Copy as custom' }))
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'My Tuning')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await user.selectOptions(langSelect(), 'zh-Hant')
    expect(screen.getByRole('combobox', { name: '調弦' })).toHaveDisplayValue('My Tuning')
  })
})

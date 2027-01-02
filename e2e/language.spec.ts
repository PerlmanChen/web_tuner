import { expect, goTo, shot, test } from './fixtures'

test.describe('語言', () => {
  test('切換成繁體中文會立即改變介面並在重新載入後保留', async ({ page, fakeMic }, testInfo) => {
    await fakeMic()
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tuner')

    // 語言切換在設定頁面
    await goTo(page, 'Settings')
    await page.getByRole('combobox', { name: 'Language' }).selectOption('zh-Hant')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('設定')
    await goTo(page, '調音', '開啟選單')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('調音器')
    await expect(page.getByRole('button', { name: '開始' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant')
    await shot(page, testInfo, '繁體中文介面')

    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('調音器')
  })

  test('zh-TW 瀏覽器首次造訪就是繁體中文', async ({ browser }, testInfo) => {
    const context = await browser.newContext({ locale: 'zh-TW' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('調音器')
    await shot(page, testInfo, 'zh-TW 首次造訪')
    await context.close()
  })

  test('zh-CN 瀏覽器顯示英文', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'zh-CN' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tuner')
    await context.close()
  })
})

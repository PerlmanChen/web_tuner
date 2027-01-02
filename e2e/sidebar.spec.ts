import { expect, goTo, openMenu, shot, sideMenu, test } from './fixtures'

const ITEMS = ['Tuner', 'Metronome', 'Scales', 'Chords', 'Settings']

test.describe('桌機 side menu', () => {
  test.beforeEach(async ({ fakeMic }) => {
    await fakeMic({ hz: 440 })
  })

  test('1280×800：左側顯示 260 px 的 side menu，不顯示 ☰', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    const nav = sideMenu(page)
    await expect(nav.getByRole('button')).toHaveText(ITEMS)
    const box = (await page.getByTestId('sidebar').locator('> div').nth(1).boundingBox())!
    expect(box).toMatchObject({ x: 0, y: 0, width: 260, height: 800 })
    await expect(page.getByRole('button', { name: 'Open menu' })).toHaveCount(0)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // 調音頁面在 side menu 右側
    const start = (await page.getByRole('button', { name: 'Start' }).boundingBox())!
    expect(start.x).toBeGreaterThan(260)
    await shot(page, testInfo, '桌機 side menu')
  })

  test('點選項目只切換右側內容，side menu 保持顯示並標示目前功能', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await goTo(page, 'Settings')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
    const settings = sideMenu(page).getByRole('button', { name: 'Settings' })
    await expect(settings).toBeVisible()
    await expect(settings).toHaveAttribute('aria-current', 'page')
    // 不只靠顏色：左側 3 px 指示條
    const shadow = await settings.evaluate((el) => getComputedStyle(el).boxShadow)
    expect(shadow).toContain('inset')
    expect(shadow).toContain('3px 0px 0px 0px')
    await expect(sideMenu(page).locator('[aria-current="page"]')).toHaveCount(1)
    await shot(page, testInfo, '桌機切換到設定')
  })

  test('平板橫向 1024×768 也使用 side menu', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await page.goto('/')
    await expect(sideMenu(page)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open menu' })).toHaveCount(0)
    await shot(page, testInfo, '平板橫向 side menu')
  })

  test('全頁選單開啟時跨越斷點，改為 side menu 且頁面不變', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 600, height: 800 })
    await page.goto('/')
    await goTo(page, 'Chords')
    await openMenu(page)
    await expect(page.getByRole('dialog')).toBeVisible()

    await page.setViewportSize({ width: 1024, height: 800 })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(sideMenu(page)).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chords')
    await shot(page, testInfo, '跨越斷點')

    // 回到小螢幕時選單維持關閉
    await page.setViewportSize({ width: 600, height: 800 })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
  })

  test('跨越斷點時聆聽不中斷', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('A4')
    await page.setViewportSize({ width: 1024, height: 768 })
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
    await expect(page.getByTestId('note')).toHaveText('A4')
    expect(await page.evaluate(() => window.__fakeMic.calls)).toBe(1)
  })
})

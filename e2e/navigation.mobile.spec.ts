import { expect, goTo, openMenu, shot, test } from './fixtures'

const ITEMS = ['Tuner', 'Metronome', 'Scales', 'Chords', 'Settings']

test.describe('小螢幕導覽（360×640）', () => {
  test.beforeEach(async ({ page, fakeMic }) => {
    await page.setViewportSize({ width: 360, height: 640 })
    await fakeMic({ hz: 440 })
    await page.goto('/')
  })

  test('選單項目依序排列、沒有箭頭，載入時顯示調音頁面', async ({ page }, testInfo) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tuner')
    const dialog = await openMenu(page)
    const items = dialog.getByRole('navigation').getByRole('button')
    await expect(items).toHaveText(ITEMS)
    await expect(dialog.getByRole('navigation')).not.toContainText('›')
    for (const item of await items.all()) await expect(item.locator('svg')).toHaveCount(1)
    await shot(page, testInfo, '全頁選單')
  })

  test('全頁選單覆蓋整個視窗，背後的頁面不可操作', async ({ page }) => {
    const start = page.getByRole('button', { name: 'Start' })
    const box = (await start.boundingBox())!
    const dialog = await openMenu(page)
    const size = await dialog.boundingBox()
    expect(size).toMatchObject({ x: 0, y: 0, width: 360, height: 640 })
    // 開始鍵原本的位置現在被選單蓋住
    const hit = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x!, y!)?.closest('[role="dialog"]') !== null,
      [box.x + box.width / 2, box.y + box.height / 2],
    )
    expect(hit).toBe(true)
    await expect(start).toBeHidden()
  })

  test('選擇項目後選單關閉、切換頁面，每頁左上角都有 ☰', async ({ page }, testInfo) => {
    for (const item of ['Metronome', 'Scales', 'Chords', 'Settings', 'Tuner']) {
      await goTo(page, item)
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
      const menu = page.getByRole('button', { name: 'Open menu' })
      const box = (await menu.boundingBox())!
      expect(box.x).toBeLessThan(40)
      expect(box.y).toBeLessThan(40)
      if (item === 'Settings') await shot(page, testInfo, '設定頁面')
      if (item === 'Metronome') await shot(page, testInfo, '即將推出-節拍器')
    }
  })

  test('關閉按鈕與 Esc 只關閉選單，焦點回到 ☰', async ({ page }) => {
    await goTo(page, 'Chords')
    let dialog = await openMenu(page)
    await dialog.getByRole('button', { name: 'Close menu' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chords')
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused()

    dialog = await openMenu(page)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused()
  })

  test('開啟選單時目前功能被標示並取得焦點', async ({ page }, testInfo) => {
    await goTo(page, 'Settings')
    const dialog = await openMenu(page)
    const settings = dialog.getByRole('button', { name: 'Settings', exact: true })
    await expect(settings).toHaveAttribute('aria-current', 'page')
    await expect(settings).toBeFocused()
    // 不只靠顏色：目前功能有 2 px 外框
    const border = await settings.evaluate((el) => getComputedStyle(el).borderTopWidth)
    expect(border).toBe('2px')
    await expect(dialog.locator('[aria-current="page"]')).toHaveCount(1)
    await shot(page, testInfo, '目前功能標示')
  })

  test('Tab 只在選單內循環', async ({ page }) => {
    const dialog = await openMenu(page)
    await dialog.getByRole('button', { name: 'Settings', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Close menu' })).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(dialog.getByRole('button', { name: 'Settings', exact: true })).toBeFocused()
  })

  test('即將推出頁面只有標題與說明', async ({ page }) => {
    for (const item of ['Metronome', 'Scales', 'Chords']) {
      await goTo(page, item)
      await expect(page.getByTestId('coming-soon')).toHaveText('Coming soon')
      await expect(page.getByRole('button')).toHaveCount(1)
      await expect(page.getByRole('combobox')).toHaveCount(0)
    }
  })

  test('點樂器摘要開啟設定頁面，變更樂器後回到調音', async ({ page }, testInfo) => {
    await page.getByTestId('instrument-summary').click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
    await expect(page.getByRole('combobox', { name: 'Instrument' })).toBeVisible()
    await expect(page.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Language' })).toBeVisible()
    await page.getByRole('combobox', { name: 'Instrument' }).selectOption('cello')

    await goTo(page, 'Tuner')
    await expect(page.getByTestId('instrument-summary')).toContainText('Cello')
    await expect(page.getByRole('group', { name: 'Strings' }).getByRole('button')).toHaveText([
      'Auto',
      'C2',
      'G2',
      'D3',
      'A3',
    ])
    await expect(page.getByRole('combobox', { name: 'Language' })).toHaveCount(0)
    await shot(page, testInfo, '調音頁面-大提琴')
  })

  test('聆聽中切換頁面會停止聆聽，回來後需要再按開始', async ({ page }) => {
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
    await goTo(page, 'Settings')
    await goTo(page, 'Tuner')
    await expect(page.getByRole('button', { name: 'Start' })).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByText('Press Start, then play a note')).toBeVisible()
    expect(await page.evaluate(() => window.__fakeMic.calls)).toBe(1)
  })
})

import { expect, shot, test } from './fixtures'

const noHorizontalScroll = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)

const noVerticalScroll = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight + 1)

/** 假麥克風播放 110 Hz（A2），對應吉他弦，所以明確選擇吉他。 */
const selectGuitar = (page: import('@playwright/test').Page) =>
  page.getByRole('combobox', { name: 'Instrument' }).selectOption('guitar')

test.describe('平板與桌機版面', () => {
  test.beforeEach(async ({ fakeMic }) => {
    await fakeMic({ hz: 110 })
  })

  test('平板橫向 1024x768 可同時看到儀表與弦清單，不需垂直捲動', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await page.goto('/')

    await expect(page.getByRole('meter')).toBeInViewport({ ratio: 0.9 })
    await expect(page.getByRole('group', { name: 'Strings' })).toBeInViewport({ ratio: 0.9 })
    expect(await noVerticalScroll(page)).toBe(true)
    expect(await noHorizontalScroll(page)).toBe(true)
    await shot(page, testInfo, '平板橫向')
  })

  test('平板直向 768x1024 無水平捲動', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')
    expect(await noHorizontalScroll(page)).toBe(true)
    await shot(page, testInfo, '平板直向')
  })

  test('桌機寬螢幕版面', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await selectGuitar(page)
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('target')).toHaveText('Target A2')
    expect(await noVerticalScroll(page)).toBe(true)
    await shot(page, testInfo, '桌機')
  })
})

test.describe('鍵盤操作', () => {
  test('以鍵盤可操作 Start/Stop、樂器與琴弦', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 110 })
    await page.goto('/')
    await selectGuitar(page)

    // 以 Tab 走訪，確認樂器與琴弦控制項都能聚焦
    await page.getByRole('combobox', { name: 'Instrument' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Auto' })).toBeFocused()

    await page.getByRole('button', { name: 'Tune string E2' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Tune string E2' })).toHaveAttribute('aria-pressed', 'true')

    await page.getByRole('button', { name: 'Auto' }).focus()
    await page.keyboard.press('Space')
    await expect(page.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true')

    // Start 與 Stop
    await page.getByRole('button', { name: 'Start' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
    await shot(page, testInfo, '鍵盤操作')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  })

  test('聚焦時有可見的外框', async ({ page, fakeMic }) => {
    await fakeMic()
    await page.goto('/')
    const start = page.getByRole('button', { name: 'Start' })
    await start.focus()
    const outline = await start.evaluate((el) => getComputedStyle(el).outlineWidth)
    expect(parseFloat(outline)).toBeGreaterThan(0)
  })
})

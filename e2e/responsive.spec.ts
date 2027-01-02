import { expect, selectInstrument, shot, sideMenu, test } from './fixtures'

const noHorizontalScroll = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)

const noVerticalScroll = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight + 1)

/** 假麥克風播放 110 Hz（A2），對應吉他弦，所以明確選擇吉他。 */
const selectGuitar = (page: import('@playwright/test').Page) => selectInstrument(page, 'guitar')

test.describe('平板與桌機版面', () => {
  test.beforeEach(async ({ fakeMic }) => {
    await fakeMic({ hz: 110 })
  })

  test('平板橫向 1024x768 可同時看到 side menu、儀表與弦清單，不需垂直捲動', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await page.goto('/')

    await expect(sideMenu(page)).toBeInViewport()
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
  test('以鍵盤可操作 side menu、收合按鈕、Start/Stop、樂器摘要、琴弦與設定頁面控制項', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 110 })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim())

    // side menu：第一個 Tab 停在收合按鈕，Enter 收合、再按一次展開，焦點留在按鈕上
    await page.keyboard.press('Tab')
    expect(await focused()).toBe('Collapse menu')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('sidebar')).toHaveAttribute('data-state', 'collapsed')
    expect(await focused()).toBe('Expand menu')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('sidebar')).toHaveAttribute('data-state', 'expanded')

    // 依序 Tab 走訪所有選單項目，Enter 進入設定頁面
    const items = ['Tuner', 'Metronome', 'Scales', 'Chords', 'Settings']
    for (const item of items) {
      await page.keyboard.press('Tab')
      expect(await focused()).toBe(item)
    }
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()

    // 設定頁面：樂器、參考音高、Reset、語言都能以 Tab 聚焦並以鍵盤操作
    await page.keyboard.press('Tab')
    const instrument = page.getByRole('combobox', { name: 'Instrument' })
    await expect(instrument).toBeFocused()
    // 原生 <select> 的鍵盤選值由作業系統決定（macOS 會開啟系統選單），這裡只驗證可聚焦
    await instrument.selectOption('guitar')

    await page.keyboard.press('Tab')
    const refPitch = page.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await expect(refPitch).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect(refPitch).toHaveValue('441')

    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Reset' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(refPitch).toHaveValue('440')

    await page.keyboard.press('Tab')
    await expect(page.getByRole('combobox', { name: 'Language' })).toBeFocused()
    await shot(page, testInfo, '鍵盤操作-設定頁面')

    // 回到調音頁面：Start/Stop、樂器摘要與琴弦
    await sideMenu(page).getByRole('button', { name: 'Tuner' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Start' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Stop' })).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(page.getByTestId('instrument-summary')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Auto' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Tune string E2' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Tune string E2' })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Auto' }).focus()
    await page.keyboard.press('Space')
    await expect(page.getByRole('button', { name: 'Auto' })).toHaveAttribute('aria-pressed', 'true')
    await shot(page, testInfo, '鍵盤操作')

    await page.getByRole('button', { name: 'Stop' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()

    // 樂器摘要以 Enter 開啟設定頁面
    await page.getByTestId('instrument-summary').focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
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

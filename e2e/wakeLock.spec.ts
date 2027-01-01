import { expect, test } from './fixtures'

/** 記錄 wake lock 的取得與釋放，讓測試能觀察行為。 */
async function trackWakeLock(page: import('@playwright/test').Page, supported: boolean) {
  await page.addInitScript((isSupported) => {
    const calls: string[] = []
    Object.defineProperty(window, '__wakeLock', { value: calls })
    if (!isSupported) {
      // @ts-expect-error 測試中刻意移除 API
      delete navigator.wakeLock
      Object.defineProperty(navigator, 'wakeLock', { value: undefined, configurable: true })
      return
    }
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: async () => {
          calls.push('request')
          return { released: false, release: async () => void calls.push('release') }
        },
      },
    })
  }, supported)
}

test.describe('螢幕喚醒', () => {
  test('支援時於聆聽期間保持喚醒，停止後釋放', async ({ page, fakeMic }) => {
    await trackWakeLock(page, true)
    await fakeMic()
    await page.goto('/')
    expect(await page.evaluate(() => window.__wakeLock)).toEqual([])

    await page.getByRole('button', { name: 'Start' }).click()
    await expect.poll(() => page.evaluate(() => window.__wakeLock)).toEqual(['request'])

    await page.getByRole('button', { name: 'Stop' }).click()
    await expect.poll(() => page.evaluate(() => window.__wakeLock)).toEqual(['request', 'release'])
  })

  test('不支援時聆聽照常運作且沒有錯誤', async ({ page, fakeMic }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await trackWakeLock(page, false)
    await fakeMic({ hz: 440 })
    await page.goto('/')

    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('A4')
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(errors).toEqual([])
  })
})

import { expect, shot, test } from './fixtures'

const BASE = process.env.BASE_PATH ?? '/'
const ORIGIN = 'http://localhost:4174'

/**
 * 等 service worker 啟用、接管頁面且 precache 寫入完成。
 * 用 expect.poll 而不是 page.waitForFunction：後者不會 await async predicate，
 * 回傳的 Promise 會被當成 truthy，等於沒等。
 */
async function waitForServiceWorker(page: import('@playwright/test').Page) {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const reg = await navigator.serviceWorker.getRegistration()
          if (reg?.active?.state !== 'activated') return false
          if (navigator.serviceWorker.controller === null) return false
          for (const name of await caches.keys()) {
            const cache = await caches.open(name)
            // precache 的 key 帶 __WB_REVISION__，需要 ignoreSearch
            if (await cache.match('index.html', { ignoreSearch: true })) return true
          }
          return false
        }),
      { timeout: 30_000 },
    )
    .toBe(true)
}

test.describe('PWA 安裝性與離線', () => {
  test('manifest 內容符合安裝條件', async ({ page }) => {
    await page.goto('./')
    const href = await page.locator('link[rel="manifest"]').getAttribute('href')
    expect(href).toBeTruthy()

    const manifest = await (await page.request.get(new URL(href!, page.url()).toString())).json()
    expect(manifest).toMatchObject({
      name: 'Tuner',
      short_name: 'Tuner',
      display: 'standalone',
      start_url: BASE,
      scope: BASE,
      theme_color: '#101418',
      background_color: '#101418',
    })

    const icons = manifest.icons as Array<{ src: string; sizes: string; purpose?: string }>
    expect(icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
    expect(icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512')).toBe(true)

    for (const icon of icons) {
      const res = await page.request.get(new URL(icon.src, new URL(href!, page.url())).toString())
      expect(res.status(), icon.src).toBe(200)
      expect(res.headers()['content-type']).toContain('image/png')
    }
  })

  test('註冊 service worker 後可離線重新載入並正常調音', async ({ page, context, fakeMic }, testInfo) => {
    await fakeMic({ hz: 440 })
    await page.goto('./')
    await waitForServiceWorker(page)

    await context.setOffline(true)
    await page.reload()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tuner')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('A4')
    await expect(page.getByTestId('readout')).toHaveAttribute('data-tone', 'in-tune', { timeout: 3000 })
    await shot(page, testInfo, '離線重新載入')

    // 參考音也必須能離線運作
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByText('Detection is paused while the tone plays.')).toBeVisible()
    await context.setOffline(false)
  })

  test('聆聽期間不發出任何外部請求', async ({ page, fakeMic }) => {
    const requests: string[] = []
    page.on('request', (r) => requests.push(r.url()))

    await fakeMic({ hz: 440 })
    await page.goto('./')
    await waitForServiceWorker(page)
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('A4')
    await page.getByRole('button', { name: 'Play' }).click()
    await page.waitForTimeout(1000)

    const foreign = requests.filter((url) => !url.startsWith(ORIGIN) && !url.startsWith('data:') && !url.startsWith('blob:'))
    expect(foreign).toEqual([])
  })
})

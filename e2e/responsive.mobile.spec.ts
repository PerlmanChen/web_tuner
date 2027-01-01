import { expect, shot, test } from './fixtures'

/** 規格要求最小支援 360 px 寬。 */
test.use({ viewport: { width: 360, height: 640 } })

const MIN_TAP = 44

async function hasHorizontalScroll(page: import('@playwright/test').Page) {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
}

/** 回傳高度或寬度小於 44 px 的控制項，用來檢查觸控目標大小。 */
async function tooSmallControls(page: import('@playwright/test').Page) {
  return page.evaluate((min) => {
    const selector = 'button, select, input:not([type="radio"]), [role="button"]'
    return [...document.querySelectorAll(selector)]
      .map((el) => {
        const rect = el.getBoundingClientRect()
        return { text: el.textContent?.trim() || el.getAttribute('aria-label') || el.id, h: rect.height, w: rect.width }
      })
      .filter((c) => c.h > 0 && (c.h < min - 0.5 || c.w < min - 0.5))
  }, MIN_TAP)
}

test.describe('手機直向版面', () => {
  test.beforeEach(async ({ page, fakeMic }) => {
    await fakeMic({ hz: 110 })
    await page.goto('/')
    // 假麥克風播放 110 Hz（A2），對應吉他弦
    await page.getByRole('combobox', { name: 'Instrument' }).selectOption('guitar')
  })

  test('360 px 寬不需水平捲動就能操作所有控制項', async ({ page }, testInfo) => {
    expect(await hasHorizontalScroll(page)).toBe(false)

    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('A2')
    expect(await hasHorizontalScroll(page)).toBe(false)
    await shot(page, testInfo, '手機直向-樂器模式')
  })

  test('360×640 時讀數、弦清單與開始鍵都在第一屏', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 360, height: 640 })
    const bottom = async (name: string, locator: import('@playwright/test').Locator) => {
      const box = await locator.boundingBox()
      expect(box, name).not.toBeNull()
      return { name, top: Math.round(box!.y), bottom: Math.round(box!.y + box!.height) }
    }
    const items = [
      await bottom('讀數', page.getByTestId('readout')),
      await bottom('弦清單', page.getByRole('group', { name: 'Strings' })),
      await bottom('開始鍵', page.getByRole('button', { name: 'Start' })),
    ]
    for (const item of items) {
      expect(item.top, `${item.name} 的上緣`).toBeGreaterThanOrEqual(0)
      expect(item.bottom, `${item.name} 的下緣`).toBeLessThanOrEqual(640)
    }
    testInfo.annotations.push({ type: '位置', description: items.map((i) => `${i.name} ${i.top}–${i.bottom}px`).join('、') })
    await shot(page, testInfo, '手機直向第一屏')
  })

  test('觸控目標至少 44 px', async ({ page }) => {
    expect(await tooSmallControls(page)).toEqual([])
  })

  test('手機橫向仍可操作且無水平捲動', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 640, height: 360 })
    await expect(page.getByRole('group', { name: 'Strings' })).toBeVisible()
    expect(await hasHorizontalScroll(page)).toBe(false)
    await shot(page, testInfo, '手機橫向')
  })
})

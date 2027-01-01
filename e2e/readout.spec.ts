import { expect, shot, test } from './fixtures'

const cents = (hz: number, ref: number) => 1200 * Math.log2(hz / ref)

/** 讀數一律以目前樂器的弦為基準，所以每個案例都明確選擇樂器。 */
const selectInstrument = (page: import('@playwright/test').Page, id: string) =>
  page.getByRole('combobox', { name: 'Instrument' }).selectOption(id)

test.describe('調音指示器', () => {
  test('330 Hz 顯示 E4 與偏差、Hz', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 330 })
    await page.goto('/')
    await selectInstrument(page, 'guitar')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('E4')
    await expect(page.getByTestId('hz')).toContainText(/3(29|30)\.\d Hz/)
    await shot(page, testInfo, 'E4')
  })

  test('偏低 20 cents 時指針在偏低側並顯示「調高」', async ({ page, fakeMic }, testInfo) => {
    const a4 = 440 * 2 ** (-20 / 1200)
    await fakeMic({ hz: a4 })
    await page.goto('/')
    await selectInstrument(page, 'violin')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('cue')).toContainText('Tune up')
    const angle = Number(await page.getByTestId('needle').getAttribute('data-angle'))
    expect(angle).toBeLessThan(0)
    expect(Math.round(cents(a4, 440))).toBe(-20)
    // After smoothing settles the readout matches the input within 1 cent.
    await expect(page.getByTestId('cents')).toContainText(/[−-](19|20|21) cents/)
    await shot(page, testInfo, '偏低 20 cents')
  })

  test('穩定的準確音顯示綠色與加粗指針', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 440 })
    await page.goto('/')
    await selectInstrument(page, 'violin')
    await page.getByRole('button', { name: 'Start' }).click()

    const readout = page.getByTestId('readout')
    await expect(readout).toHaveAttribute('data-tone', 'in-tune', { timeout: 3000 })
    await expect(page.getByTestId('needle')).toHaveCSS('stroke', 'rgb(61, 220, 132)')
    await expect(page.getByTestId('needle')).toHaveCSS('stroke-width', '8px')
    await expect(page.getByTestId('note')).toHaveCSS('color', 'rgb(61, 220, 132)')
    await expect(page.getByTestId('cue')).not.toContainText('In tune')
    await shot(page, testInfo, '準確-綠色')
  })

  test('準確後偏差在 ±5 與 ±8 之間維持綠色', async ({ page, fakeMic }) => {
    await fakeMic({ hz: 440 })
    await page.goto('/')
    await selectInstrument(page, 'violin')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('readout')).toHaveAttribute('data-tone', 'in-tune', { timeout: 3000 })

    await page.evaluate(() => window.__fakeMic.setHz(440 * 2 ** (6.5 / 1200)))
    await expect(page.getByTestId('cents')).toContainText(/\+(6|7) cents/, { timeout: 3000 })
    await expect(page.getByTestId('readout')).toHaveAttribute('data-tone', 'in-tune')
  })

  test('偏離超過 ±8 cents 後改回紅色', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 440 })
    await page.goto('/')
    await selectInstrument(page, 'violin')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('readout')).toHaveAttribute('data-tone', 'in-tune', { timeout: 3000 })

    await page.evaluate(() => window.__fakeMic.setHz(440 * 2 ** (30 / 1200)))
    await expect(page.getByTestId('readout')).toHaveAttribute('data-tone', 'off')
    await expect(page.getByTestId('note')).toHaveCSS('color', 'rgb(255, 111, 125)')
    await expect(page.getByTestId('needle')).toHaveCSS('stroke-width', '4px')
    await expect(page.getByTestId('cue')).toContainText('Tune down')
    await shot(page, testInfo, '偏離-紅色')
  })

  test('靜音時顯示閒置讀數', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 440, amp: 0 })
    await page.goto('/')
    await selectInstrument(page, 'violin')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByText('Play a note')).toBeVisible()
    await page.waitForTimeout(500)
    await expect(page.getByTestId('note')).toHaveText('–')
    await shot(page, testInfo, '靜音')
  })
})

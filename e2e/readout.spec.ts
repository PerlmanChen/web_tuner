import { expect, shot, test } from './fixtures'

const cents = (hz: number, ref: number) => 1200 * Math.log2(hz / ref)

test.describe('調音指示器', () => {
  test('330 Hz 顯示 E4 與偏差、Hz', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 330 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('E4')
    await expect(page.getByTestId('hz')).toContainText(/3(29|30)\.\d Hz/)
    await shot(page, testInfo, 'e4')
  })

  test('偏低 20 cents 時指針在偏低側並顯示「調高」', async ({ page, fakeMic }, testInfo) => {
    const a4 = 440 * 2 ** (-20 / 1200)
    await fakeMic({ hz: a4 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('cue')).toContainText('Tune up')
    const angle = Number(await page.getByTestId('needle').getAttribute('data-angle'))
    expect(angle).toBeLessThan(0)
    expect(Math.round(cents(a4, 440))).toBe(-20)
    // After smoothing settles the readout matches the input within 1 cent.
    await expect(page.getByTestId('cents')).toContainText(/[−-](19|20|21) cents/)
    await shot(page, testInfo, 'flat')
  })

  test('穩定的準確音顯示準確狀態', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 440 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('cue')).toContainText('In tune', { timeout: 3000 })
    await expect(page.getByTestId('readout')).toHaveClass(/readout--in-tune/)
    await shot(page, testInfo, 'in-tune')

    await page.evaluate(() => window.__fakeMic.setHz(440 * 2 ** (30 / 1200)))
    await expect(page.getByTestId('cue')).toContainText('Tune down')
  })

  test('靜音時顯示閒置讀數', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 440, amp: 0 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByText('Play a note')).toBeVisible()
    await page.waitForTimeout(500)
    await expect(page.getByTestId('note')).toHaveText('–')
    await shot(page, testInfo, 'silence')
  })
})

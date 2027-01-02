import { expect, goTo, shot, test } from './fixtures'

test.describe('參考音高', () => {
  test('參考音高改成 432 Hz 後套用到偵測並在重新載入後保留', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 432 })
    await page.goto('/')
    // 預設樂器是小提琴，A 弦就是 A4；參考音高在設定頁面
    await goTo(page, 'Settings')
    const field = page.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await field.fill('432')
    await field.press('Enter')

    await goTo(page, 'Tuner')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('A4')
    await expect(page.getByTestId('cents')).toHaveText('0 cents')
    await shot(page, testInfo, '參考音高 432 Hz')

    await page.reload()
    await goTo(page, 'Settings')
    await expect(page.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })).toHaveValue('432')
  })

  test('輸入 400 Hz 會被夾到 415 Hz 並告知使用者', async ({ page, fakeMic }, testInfo) => {
    await fakeMic()
    await page.goto('/')
    await goTo(page, 'Settings')
    const field = page.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await field.fill('400')
    await field.press('Enter')

    await expect(field).toHaveValue('415')
    await expect(page.getByRole('alert')).toContainText('must be between 415 and 466 Hz')
    await shot(page, testInfo, '參考音高超出範圍')

    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(field).toHaveValue('440')
  })
})

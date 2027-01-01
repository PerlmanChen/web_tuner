import { expect, shot, test } from './fixtures'

test.describe('參考音與參考音高', () => {
  test('播放參考音時暫停偵測，停止後恢復', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 440 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('A4')

    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByText('Detection is paused while the tone plays.')).toBeVisible()
    await expect(page.getByTestId('note')).toHaveText('–')
    await shot(page, testInfo, '播放參考音')

    await page.getByRole('button', { name: 'Stop tone' }).click()
    await expect(page.getByTestId('note')).toHaveText('A4')
  })

  test('可選任意音，顯示對應頻率', async ({ page, fakeMic }, testInfo) => {
    await fakeMic()
    await page.goto('/')
    await page.getByRole('combobox', { name: 'Note' }).selectOption('C#')
    await page.getByRole('combobox', { name: 'Octave' }).selectOption('3')
    await expect(page.getByTestId('tone-hz')).toHaveText('C#3 · 138.6 Hz')
    await shot(page, testInfo, '選擇 C#3')
  })

  test('參考音高改成 432 Hz 後同時套用到偵測與參考音', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 432 })
    await page.goto('/')
    const field = page.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })
    await field.fill('432')
    await field.press('Enter')
    await expect(page.getByTestId('tone-hz')).toHaveText('A4 · 432.0 Hz')

    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('A4')
    await expect(page.getByTestId('cents')).toHaveText('0 cents')
    await shot(page, testInfo, '參考音高 432 Hz')

    await page.reload()
    await expect(page.getByRole('spinbutton', { name: 'Reference pitch A4 (Hz)' })).toHaveValue('432')
  })

  test('輸入 400 Hz 會被夾到 415 Hz 並告知使用者', async ({ page, fakeMic }, testInfo) => {
    await fakeMic()
    await page.goto('/')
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

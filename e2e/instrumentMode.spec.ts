import { expect, shot, test } from './fixtures'

/** Equal-tempered frequency at A4 = 440 Hz. */
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

test.describe('樂器模式與選弦', () => {
  test('自動選弦會標示最接近的弦', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: hz(50) }) // D3
    await page.goto('/')
    await page.getByRole('radio', { name: 'Instrument' }).check()
    await page.getByRole('button', { name: 'Start' }).click()

    const d3 = page.getByRole('button', { name: 'Tune string D3' })
    await expect(d3).toHaveAttribute('aria-current', 'true')
    await expect(page.getByTestId('target')).toHaveText('Target D3')
    await shot(page, testInfo, '自動選弦')
  })

  test('手動選弦後以該弦為基準，按 Auto 可還原', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: hz(45) }) // A2
    await page.goto('/')
    await page.getByRole('radio', { name: 'Instrument' }).check()
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('target')).toHaveText('Target A2')

    await page.getByRole('button', { name: 'Tune string E2' }).click()
    await expect(page.getByTestId('target')).toHaveText('Target E2')
    await expect(page.getByTestId('note')).toHaveText('A2')
    await expect(page.getByTestId('cents')).toContainText('+500 cents')
    await shot(page, testInfo, '手動選弦')

    await page.getByRole('button', { name: 'Auto' }).click()
    await expect(page.getByTestId('target')).toHaveText('Target A2')
  })

  test('切換樂器與調弦會更新弦清單', async ({ page, fakeMic }, testInfo) => {
    await fakeMic()
    await page.goto('/')
    await page.getByRole('radio', { name: 'Instrument' }).check()
    await page.getByRole('combobox', { name: 'Tuning' }).selectOption('guitar.dropD')
    await expect(page.getByRole('button', { name: /Tune string/ })).toHaveCount(6)
    await expect(page.getByRole('button', { name: 'Tune string D2' })).toBeVisible()

    await page.getByRole('combobox', { name: 'Instrument' }).selectOption('ukulele')
    await expect(page.getByRole('combobox', { name: 'Tuning' })).toHaveValue('ukulele.standard')
    await expect(page.getByRole('group', { name: 'Strings' }).getByRole('button')).toHaveText([
      'Auto',
      'G4',
      'C4',
      'E4',
      'A4',
    ])
    await shot(page, testInfo, '烏克麗麗調弦')
  })

  test('Chromatic 模式不顯示樂器控制項', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 330 })
    await page.goto('/')
    await expect(page.getByRole('group', { name: 'Strings' })).toBeHidden()

    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('E4')
    await expect(page.getByTestId('target')).toBeHidden()
    await shot(page, testInfo, 'Chromatic 模式')
  })
})

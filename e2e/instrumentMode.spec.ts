import { expect, shot, test } from './fixtures'

/** Equal-tempered frequency at A4 = 440 Hz. */
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** 讀數以目前樂器的弦為基準，所以需要特定弦的案例都明確選擇樂器。 */
const selectInstrument = (page: import('@playwright/test').Page, id: string) =>
  page.getByRole('combobox', { name: 'Instrument' }).selectOption(id)

test.describe('樂器模式與選弦', () => {
  test('第一次開啟時預設為 Violin', async ({ page, fakeMic }, testInfo) => {
    await fakeMic()
    await page.goto('/')
    await expect(page.getByRole('combobox', { name: 'Instrument' })).toHaveValue('violin')
    await expect(page.getByRole('group', { name: 'Strings' }).getByRole('button')).toHaveText([
      'Auto',
      'G3',
      'D4',
      'A4',
      'E5',
    ])
    await shot(page, testInfo, '預設小提琴')
  })

  test('自動選弦會標示最接近的弦', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: hz(50) }) // D3
    await page.goto('/')
    await selectInstrument(page, 'guitar')
    await page.getByRole('button', { name: 'Start' }).click()

    const d3 = page.getByRole('button', { name: 'Tune string D3' })
    await expect(d3).toHaveAttribute('aria-current', 'true')
    await expect(page.getByTestId('target')).toHaveText('Target D3')
    await shot(page, testInfo, '自動選弦')
  })

  test('手動選弦後以該弦為基準，按 Auto 可還原', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: hz(45) }) // A2
    await page.goto('/')
    await selectInstrument(page, 'guitar')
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

  test('切換樂器會更新弦清單，且沒有調弦選單', async ({ page, fakeMic }, testInfo) => {
    await fakeMic()
    await page.goto('/')
    await selectInstrument(page, 'guitar')
    await expect(page.getByRole('combobox', { name: 'Tuning' })).toBeHidden()
    await expect(page.getByRole('button', { name: /Tune string/ })).toHaveCount(6)
    await expect(page.getByRole('button', { name: 'Tune string E2' })).toBeVisible()

    await page.getByRole('combobox', { name: 'Instrument' }).selectOption('ukulele')
    await expect(page.getByRole('group', { name: 'Strings' }).getByRole('button')).toHaveText([
      'Auto',
      'G4',
      'C4',
      'E4',
      'A4',
    ])
    await shot(page, testInfo, '烏克麗麗調弦')
  })

  test('沒有模式切換，讀數一律以最近的弦為基準', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 330 })
    await page.goto('/')
    await selectInstrument(page, 'guitar')
    await expect(page.getByRole('radio', { name: 'Chromatic' })).toBeHidden()
    await expect(page.getByRole('group', { name: 'Strings' })).toBeVisible()

    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByTestId('note')).toHaveText('E4')
    await expect(page.getByTestId('target')).toHaveText('Target E4')
    await shot(page, testInfo, '樂器模式讀數')
  })
})

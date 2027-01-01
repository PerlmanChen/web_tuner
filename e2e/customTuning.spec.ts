import { expect, shot, test } from './fixtures'

test.describe('自訂調弦', () => {
  test.beforeEach(async ({ page, fakeMic }) => {
    await fakeMic()
    await page.goto('/')
    await page.getByRole('radio', { name: 'Instrument' }).check()
  })

  test('從內建調弦複製並把第 1 條弦改成 C2', async ({ page }, testInfo) => {
    await page.getByRole('button', { name: 'Copy as custom' }).click()
    await page.getByLabel('Name').fill('Low C')
    await page.getByLabel('String 1').fill('C2')
    await shot(page, testInfo, '編輯器')

    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('combobox', { name: 'Tuning' })).toHaveValue(/.+/)
    await expect(page.getByRole('combobox', { name: 'Tuning' })).toContainText('Low C')
    await expect(page.getByRole('group', { name: 'Strings' }).getByRole('button')).toHaveText([
      'Auto',
      'C2',
      'A2',
      'D3',
      'G3',
      'B3',
      'E4',
    ])
    await shot(page, testInfo, '自訂調弦已選取')

    await page.reload()
    await page.getByRole('radio', { name: 'Instrument' }).check()
    await expect(page.getByRole('button', { name: 'Tune string C2' })).toBeVisible()
  })

  test('音高超出範圍時拒絕並顯示訊息', async ({ page }, testInfo) => {
    await page.getByRole('button', { name: 'Copy as custom' }).click()
    await page.getByLabel('String 2').fill('C9')
    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByRole('alert')).toContainText('between 16 Hz and 4200 Hz')
    await expect(page.getByLabel('String 2')).toHaveAttribute('aria-invalid', 'true')
    await shot(page, testInfo, '音高超出範圍')
  })

  test('刪除選取中的自訂調弦後改選 Standard', async ({ page }, testInfo) => {
    await page.getByRole('button', { name: 'Copy as custom' }).click()
    await page.getByLabel('Name').fill('Low C')
    await page.getByRole('button', { name: 'Save' }).click()

    await page.getByRole('button', { name: 'Delete' }).click()
    const confirm = page.getByRole('alertdialog')
    await expect(confirm).toContainText('Low C')
    await shot(page, testInfo, '刪除確認')

    await confirm.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByRole('combobox', { name: 'Tuning' })).toHaveValue('guitar.standard')
    await expect(page.getByRole('button', { name: 'Copy as custom' })).toBeVisible()
  })
})

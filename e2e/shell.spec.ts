import { expect, shot, test } from './fixtures'

test.describe('App 外框與麥克風啟動', () => {
  test('載入時不要求麥克風', async ({ page, fakeMic }, testInfo) => {
    await fakeMic()
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => window.__fakeMic.calls)).toBe(0)
    await shot(page, testInfo, 'idle')
  })

  test('Start 以原始音訊 constraints 開始聆聽，Stop 結束', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ hz: 440 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start' }).click()

    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
    await expect(page.getByText('Listening')).toBeVisible()
    const constraints = await page.evaluate(() => window.__fakeMic.constraints)
    expect(constraints?.audio).toEqual({ echoCancellation: false, noiseSuppression: false, autoGainControl: false })
    await shot(page, testInfo, 'listening')

    await page.getByRole('button', { name: 'Stop' }).click()
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  })

  test('權限被拒顯示錯誤與重試', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ deny: 'NotAllowedError' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByRole('alert')).toContainText('Microphone access is required')
    await shot(page, testInfo, 'permission-denied')

    await page.evaluate(() => (window.__fakeMic.deny = null))
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  })

  test('沒有麥克風時顯示錯誤並維持閒置', async ({ page, fakeMic }, testInfo) => {
    await fakeMic({ deny: 'NotFoundError' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.getByRole('alert')).toContainText('No microphone was found')
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
    await shot(page, testInfo, 'no-device')
  })
})

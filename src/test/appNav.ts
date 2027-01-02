import { screen, waitFor, within } from '@testing-library/react'
import type userEvent from '@testing-library/user-event'

type User = ReturnType<typeof userEvent.setup>

/** 在任何頁面點 ☰ 開啟全頁選單。 */
export async function openMenu(user: User, name = 'Open menu') {
  await user.click(screen.getByRole('button', { name }))
  return screen.getByRole('dialog')
}

/** 從選單切換到指定功能。 */
export async function goTo(user: User, item: string, menuName = 'Open menu') {
  const dialog = await openMenu(user, menuName)
  await user.click(within(dialog).getByRole('button', { name: item }))
  // 換頁後焦點會移到頁面標題；等它完成，避免之後的輸入被搶走焦點
  await waitFor(() => expect(document.activeElement?.id).toBe('page-title'))
}

/** 到設定頁面選擇樂器，再回到調音頁面。 */
export async function selectInstrument(user: User, id: string) {
  await goTo(user, 'Settings')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Instrument' }), id)
  await goTo(user, 'Tuner')
}

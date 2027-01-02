import { X } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useI18n } from '../../data/i18n/context'
import { NavItems } from './NavItems'
import type { Route } from './routes'

type Props = {
  open: boolean
  onOpenChange(open: boolean): void
  current: Route
  onSelect(route: Route): void
  /** 沒有選擇項目就關閉時（關閉按鈕、Esc），把焦點還給開啟選單的 ☰。 */
  returnFocus(): void
}

/**
 * 小螢幕的全頁選單。Radix Dialog 負責把焦點限制在選單內、Esc 關閉與背景不可操作；
 * 關閉後的焦點由 onCloseAutoFocus 決定。
 */
export function MenuDialog({ open, onOpenChange, current, onSelect, returnFocus }: Props) {
  const { t } = useI18n()
  const currentRef = useRef<HTMLButtonElement>(null)
  const selectedRef = useRef(false)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-4 overflow-y-auto rounded-none border-0 p-3 shadow-none sm:max-w-none"
        onOpenAutoFocus={(e) => {
          // 焦點直接落在目前使用的功能
          e.preventDefault()
          selectedRef.current = false
          currentRef.current?.focus()
        }}
        onCloseAutoFocus={(e) => {
          // 沒有用 DialogTrigger（☰ 在各頁面的標題列），所以自行決定焦點：
          // 選了項目時由換頁流程移到新頁面的標題，否則回到 ☰
          e.preventDefault()
          if (!selectedRef.current) returnFocus()
        }}
      >
        <div className="flex items-center gap-2">
          <DialogClose asChild>
            <Button variant="ghost" size="icon" aria-label={t('nav.close')}>
              <X aria-hidden="true" />
            </Button>
          </DialogClose>
          <DialogTitle className="text-[1.1rem] font-semibold text-muted-foreground">{t('nav.title')}</DialogTitle>
        </div>
        <nav aria-label={t('nav.title')}>
          <NavItems
            current={current}
            currentRef={currentRef}
            onSelect={(route) => {
              selectedRef.current = true
              onSelect(route)
            }}
          />
        </nav>
      </DialogContent>
    </Dialog>
  )
}

import type { Ref } from 'react'
import { cn } from '@/lib/utils'
import { useI18n } from '../../data/i18n/context'
import { NAV_ITEMS, type Route } from './routes'

type Props = {
  current: Route
  onSelect(route: Route): void
  /** 目前功能的項目，讓開啟選單時可以把焦點放上去。 */
  currentRef?: Ref<HTMLButtonElement>
}

/**
 * 全頁選單的項目。目前功能以 aria-current="page" 標記，並以外框呈現，
 * 不只靠文字顏色。項目右側不顯示箭頭。
 */
export function NavItems({ current, onSelect, currentRef }: Props) {
  const { t } = useI18n()
  return (
    <ul className="grid gap-2">
      {NAV_ITEMS.map(({ route, labelKey, Icon }) => {
        const isCurrent = route === current
        return (
          <li key={route}>
            <button
              type="button"
              ref={isCurrent ? currentRef : undefined}
              aria-current={isCurrent ? 'page' : undefined}
              className={cn(
                'flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg border-2 border-transparent bg-card px-4 text-left text-lg',
                isCurrent && 'border-primary font-semibold text-primary',
              )}
              onClick={() => onSelect(route)}
            >
              <Icon aria-hidden="true" className="size-6 shrink-0" />
              <span>{t(labelKey)}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { useSidebar } from '@/components/ui/sidebar-context'
import { useI18n } from '../../data/i18n/context'
import { NAV_ITEMS, type Route } from './routes'

type Props = { current: Route; onSelect(route: Route): void }

/**
 * 桌機的固定 side menu（不是 modal dialog）。目前功能以 aria-current="page" 標記，
 * 並以左側 3 px 指示條加背景色呈現，不只靠文字顏色。
 * 收合後寬 72 px 只剩圖示：文字以 sr-only 隱藏，accessible name 不變，
 * 滑鼠停留或聚焦時以 tooltip 顯示名稱。
 */
export function AppSidebar({ current, onSelect }: Props) {
  const { t } = useI18n()
  const { open, toggleSidebar } = useSidebar()
  const toggleLabel = t(open ? 'nav.collapse' : 'nav.expand')
  const ToggleIcon = open ? PanelLeftClose : PanelLeftOpen

  return (
    <Sidebar>
      <SidebarHeader className="min-h-[68px] flex-row items-center justify-between gap-2 px-3 group-data-[collapsible=icon]:justify-center">
        <span className="truncate pl-2 text-[1.1rem] font-semibold text-muted-foreground group-data-[collapsible=icon]:sr-only">
          {t('app.title')}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={open}
          onClick={toggleSidebar}
        >
          <ToggleIcon aria-hidden="true" />
        </Button>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={t('nav.title')}>
          <SidebarMenu>
            {NAV_ITEMS.map(({ route, labelKey, Icon }) => {
              const isCurrent = route === current
              return (
                <SidebarMenuItem key={route}>
                  <SidebarMenuButton
                    isActive={isCurrent}
                    aria-current={isCurrent ? 'page' : undefined}
                    tooltip={t(labelKey)}
                    className="data-[active=true]:shadow-[inset_3px_0_0_var(--accent)]"
                    onClick={() => onSelect(route)}
                  >
                    <Icon aria-hidden="true" />
                    <span className="group-data-[collapsible=icon]:sr-only">{t(labelKey)}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </nav>
      </SidebarContent>
    </Sidebar>
  )
}

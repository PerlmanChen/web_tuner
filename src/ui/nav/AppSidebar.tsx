import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { useI18n } from '../../data/i18n/context'
import { NAV_ITEMS, type Route } from './routes'

type Props = { current: Route; onSelect(route: Route): void }

/**
 * 桌機的固定 side menu（不是 modal dialog）。目前功能以 aria-current="page" 標記，
 * 並以左側 3 px 指示條加背景色呈現，不只靠文字顏色。
 */
export function AppSidebar({ current, onSelect }: Props) {
  const { t } = useI18n()
  return (
    <Sidebar>
      <SidebarHeader className="min-h-[68px] flex-row items-center px-5">
        <span className="truncate text-[1.1rem] font-semibold text-muted-foreground">{t('app.title')}</span>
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
                    className="data-[active=true]:shadow-[inset_3px_0_0_var(--accent)]"
                    onClick={() => onSelect(route)}
                  >
                    <Icon aria-hidden="true" />
                    <span>{t(labelKey)}</span>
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

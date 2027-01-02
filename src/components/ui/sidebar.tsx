// 來源：https://ui.shadcn.com/r/styles/new-york-v4/sidebar.json（MIT），取得日期 2027-01-01。
// 修改：
// - 只保留 collapsible="icon" 的桌機版；小螢幕由呼叫端改用全螢幕 Dialog，不使用 Sheet。
// - 寬度改為 260 px／收合 72 px；選單按鈕至少 44 px（觸控目標）。
// - 移除 cookie 寫入與 Ctrl/Cmd+B 快捷鍵：收合狀態由呼叫端以受控的 open 存入設定。
// - 移除未使用的元件（Rail、Input、Separator、Group*、MenuAction、Badge、Skeleton、Sub*、Trigger）
//   與 variant／size、data-slot；import 改為個別的 @radix-ui/react-slot。
import { Slot } from '@radix-ui/react-slot'
import { type ComponentProps, type CSSProperties, useCallback, useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import { SidebarContext, type SidebarContextValue, useSidebar } from './sidebar-context'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip'

export const SIDEBAR_WIDTH = '260px'
export const SIDEBAR_WIDTH_ICON = '72px'

type ProviderProps = ComponentProps<'div'> & {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?(open: boolean): void
}

export function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange,
  className,
  style,
  children,
  ...props
}: ProviderProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const open = openProp ?? internalOpen
  const setOpen = useCallback(
    (value: boolean) => {
      if (onOpenChange) onOpenChange(value)
      else setInternalOpen(value)
    },
    [onOpenChange],
  )
  const toggleSidebar = useCallback(() => setOpen(!open), [open, setOpen])

  const value = useMemo<SidebarContextValue>(
    () => ({ state: open ? 'expanded' : 'collapsed', open, setOpen, toggleSidebar }),
    [open, setOpen, toggleSidebar],
  )

  return (
    <SidebarContext.Provider value={value}>
      <TooltipProvider delayDuration={0}>
        <div
          style={{ '--sidebar-width': SIDEBAR_WIDTH, '--sidebar-width-icon': SIDEBAR_WIDTH_ICON, ...style } as CSSProperties}
          className={cn('group/sidebar-wrapper flex min-h-svh w-full', className)}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  )
}

export function Sidebar({ className, children, ...props }: ComponentProps<'div'>) {
  const { state } = useSidebar()
  return (
    <div
      className="group peer text-sidebar-foreground"
      data-state={state}
      data-collapsible={state === 'collapsed' ? 'icon' : ''}
      data-testid="sidebar"
    >
      {/* 佔住 side menu 的寬度，讓右側內容區不被固定定位的 side menu 蓋住 */}
      <div className="relative w-(--sidebar-width) bg-transparent group-data-[collapsible=icon]:w-(--sidebar-width-icon)" />
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-10 flex h-svh w-(--sidebar-width) border-r border-sidebar-border group-data-[collapsible=icon]:w-(--sidebar-width-icon)',
          className,
        )}
        {...props}
      >
        <div className="flex h-full w-full flex-col bg-sidebar">{children}</div>
      </div>
    </div>
  )
}

export function SidebarHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-2 p-3', className)} {...props} />
}

export function SidebarContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex min-h-0 flex-1 flex-col gap-2 overflow-auto p-3 group-data-[collapsible=icon]:overflow-hidden',
        className,
      )}
      {...props}
    />
  )
}

export function SidebarMenu({ className, ...props }: ComponentProps<'ul'>) {
  return <ul className={cn('flex w-full min-w-0 flex-col gap-1', className)} {...props} />
}

export function SidebarMenuItem({ className, ...props }: ComponentProps<'li'>) {
  return <li className={cn('relative', className)} {...props} />
}

const menuButtonClass =
  'flex h-tap w-full items-center gap-3 overflow-hidden rounded-md px-3 text-left text-sm outline-hidden ring-sidebar-ring hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 [&>svg]:size-5 [&>svg]:shrink-0'

type MenuButtonProps = ComponentProps<'button'> & {
  asChild?: boolean
  isActive?: boolean
  /** 收合時滑鼠停留或聚焦所顯示的名稱。 */
  tooltip?: string
}

export function SidebarMenuButton({
  asChild = false,
  isActive = false,
  tooltip,
  className,
  type,
  ...props
}: MenuButtonProps) {
  const { state } = useSidebar()
  const Comp = asChild ? Slot : 'button'
  const button = (
    <Comp
      type={asChild ? undefined : (type ?? 'button')}
      data-active={isActive}
      className={cn(menuButtonClass, className)}
      {...props}
    />
  )
  if (!tooltip) return button
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right" align="center" hidden={state !== 'collapsed'}>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  )
}

export function SidebarInset({ className, ...props }: ComponentProps<'main'>) {
  return <main className={cn('relative flex w-full min-w-0 flex-1 flex-col bg-background', className)} {...props} />
}

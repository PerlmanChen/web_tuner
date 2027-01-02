import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SIDEBAR_WIDTH,
  SIDEBAR_WIDTH_ICON,
} from './sidebar'
import { useSidebar } from './sidebar-context'

function Toggle() {
  const { state, toggleSidebar } = useSidebar()
  return (
    <button type="button" onClick={toggleSidebar}>
      {state}
    </button>
  )
}

function Demo({ controlled = false }: { controlled?: boolean }) {
  const [open, setOpen] = useState(true)
  const props = controlled ? { open, onOpenChange: setOpen } : {}
  return (
    <SidebarProvider {...props}>
      <Sidebar>
        <SidebarHeader>
          <Toggle />
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive tooltip="Tuner" aria-current="page">
                <span>Tuner</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton>
                <span>Settings</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>content</SidebarInset>
    </SidebarProvider>
  )
}

describe('Sidebar', () => {
  it('寬度為 260 px，收合時為 72 px', () => {
    expect(SIDEBAR_WIDTH).toBe('260px')
    expect(SIDEBAR_WIDTH_ICON).toBe('72px')
    const { container } = render(<Demo />)
    const wrapper = container.firstElementChild as HTMLElement
    expect(wrapper.style.getPropertyValue('--sidebar-width')).toBe('260px')
    expect(wrapper.style.getPropertyValue('--sidebar-width-icon')).toBe('72px')
    expect(screen.getByRole('main')).toHaveTextContent('content')
  })

  it.each([false, true])('切換收合狀態（受控：%s）', async (controlled) => {
    const user = userEvent.setup()
    render(<Demo controlled={controlled} />)
    const sidebar = screen.getByTestId('sidebar')
    expect(sidebar).toHaveAttribute('data-state', 'expanded')
    expect(sidebar).toHaveAttribute('data-collapsible', '')

    await user.click(screen.getByRole('button', { name: 'expanded' }))
    expect(sidebar).toHaveAttribute('data-state', 'collapsed')
    expect(sidebar).toHaveAttribute('data-collapsible', 'icon')
  })

  it('選單按鈕標示目前功能並維持 44 px 觸控目標', () => {
    render(<Demo />)
    const tuner = screen.getByRole('button', { name: 'Tuner' })
    expect(tuner).toHaveAttribute('data-active', 'true')
    expect(tuner).toHaveAttribute('type', 'button')
    expect(tuner.className).toContain('h-tap')
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute('data-active', 'false')
  })

  it('收合時 hover 顯示提示，展開時不顯示', async () => {
    const user = userEvent.setup()
    render(<Demo />)
    await user.hover(screen.getByRole('button', { name: 'Tuner' }))
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    await user.unhover(screen.getByRole('button', { name: 'Tuner' }))

    await user.click(screen.getByRole('button', { name: 'expanded' }))
    await user.hover(screen.getByRole('button', { name: 'Tuner' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Tuner')
  })

  it('在 SidebarProvider 之外使用 useSidebar 會丟出錯誤', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Toggle />)).toThrow('useSidebar must be used within a SidebarProvider.')
    vi.restoreAllMocks()
  })
})

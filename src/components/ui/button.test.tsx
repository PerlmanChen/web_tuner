import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from './button'

describe('Button', () => {
  it('預設是 type="button"、至少 44 px 的主要按鈕', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Start</Button>)
    const button = screen.getByRole('button', { name: 'Start' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button.className).toContain('h-tap')
    expect(button.className).toContain('bg-primary')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('可指定 variant、size 與 type，並合併外部 class', () => {
    render(
      <Button variant="ghost" size="icon" type="submit" className="ml-2" aria-label="Menu">
        ☰
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Menu' })
    expect(button).toHaveAttribute('type', 'submit')
    expect(button.className).toContain('size-tap')
    expect(button.className).toContain('hover:bg-accent')
    expect(button.className).toContain('ml-2')
  })

  it('secondary variant', () => {
    render(<Button variant="secondary">Reset</Button>)
    expect(screen.getByRole('button', { name: 'Reset' }).className).toContain('bg-secondary')
  })

  it('asChild 時改用子元素，不加 type', () => {
    render(
      <Button asChild>
        <a href="#x">Link</a>
      </Button>,
    )
    const link = screen.getByRole('link', { name: 'Link' })
    expect(link).not.toHaveAttribute('type')
    expect(link.className).toContain('bg-primary')
  })
})

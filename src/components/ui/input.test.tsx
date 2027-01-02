import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input } from './input'

describe('Input', () => {
  it('傳遞原生屬性並維持 44 px 高度', async () => {
    render(<Input aria-label="Hz" type="number" min={415} max={466} className="w-24" />)
    const input = screen.getByRole('spinbutton', { name: 'Hz' })
    expect(input).toHaveAttribute('min', '415')
    expect(input.className).toContain('h-tap')
    expect(input.className).toContain('w-24')
    await userEvent.type(input, '432')
    expect(input).toHaveValue(432)
  })
})

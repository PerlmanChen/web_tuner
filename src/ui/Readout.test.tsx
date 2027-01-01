import { act, render, screen } from '@testing-library/react'
import { I18nProvider } from '../data/i18n/I18nProvider'
import type { Reading } from '../dsp/pipeline'
import { needleAngle } from './Gauge'
import { cueFor, formatCents, LIVE_INTERVAL_MS, Readout, toneFor } from './Readout'

const reading = (overrides: Partial<Reading> = {}): Reading => ({
  hz: 146.83,
  noteName: 'D3',
  cents: 0,
  targetIndex: 2,
  targetName: 'D3',
  inTune: false,
  ...overrides,
})

function renderReadout(r: Reading | null, lang: 'en' | 'zh-Hant' = 'en') {
  return render(
    <I18nProvider initialLang={lang}>
      <Readout reading={r} />
    </I18nProvider>,
  )
}

describe('needleAngle', () => {
  it('-50..+50 cents 對應 -60..+60 度，超出則停在端點', () => {
    expect(needleAngle(0)).toBe(0)
    expect(needleAngle(-25)).toBe(-30)
    expect(needleAngle(50)).toBe(60)
    expect(needleAngle(80)).toBe(60)
    expect(needleAngle(-200)).toBe(-60)
  })
})

describe('cueFor / formatCents', () => {
  it('偏低回傳調高、偏高回傳調低，準確時不顯示方向提示', () => {
    expect(cueFor(-20, false)).toBe('tuneUp')
    expect(cueFor(20, false)).toBe('tuneDown')
    expect(cueFor(3, false)).toBeNull()
    expect(cueFor(3, true)).toBeNull()
    expect(cueFor(7, true)).toBeNull()
  })

  it('沒有音高為灰色、準確為綠色、其他為紅色', () => {
    expect(toneFor(null)).toBe('idle')
    expect(toneFor(reading({ inTune: true }))).toBe('in-tune')
    expect(toneFor(reading({ inTune: false, cents: 2 }))).toBe('off')
  })

  it('格式化為帶正負號的整數', () => {
    expect(formatCents(4.6)).toBe('+5')
    expect(formatCents(-20.2)).toBe('−20')
    expect(formatCents(0.3)).toBe('0')
    expect(formatCents(-0.4)).toBe('0')
  })
})

describe('Readout', () => {
  it('沒有讀數時顯示閒置狀態', () => {
    renderReadout(null)
    expect(screen.getByTestId('note')).toHaveTextContent('–')
    expect(screen.getByRole('meter')).not.toHaveAttribute('aria-valuenow')
  })

  it('顯示音名、Hz、cents 與目標', () => {
    renderReadout(reading({ cents: 3.2 }))
    expect(screen.getByTestId('note')).toHaveTextContent('D3')
    expect(screen.getByTestId('hz')).toHaveTextContent('146.8 Hz')
    expect(screen.getByTestId('cents')).toHaveTextContent('+3 cents')
    expect(screen.getByTestId('target')).toHaveTextContent('Target D3')
  })

  it('-20 cents 時指針在偏低側並顯示「調高」文字提示', () => {
    renderReadout(reading({ cents: -20 }))
    expect(screen.getByTestId('needle')).toHaveAttribute('data-angle', '-24.0')
    expect(screen.getByTestId('cue')).toHaveTextContent('↑ Tune up')
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '-20')
  })

  it('超過 ±50 cents 時指針停在端點', () => {
    renderReadout(reading({ cents: 120 }))
    expect(screen.getByTestId('needle')).toHaveAttribute('data-angle', '60.0')
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '50')
    expect(screen.getByTestId('cue')).toHaveTextContent('Tune down')
  })

  it('準確時音名與指針為綠色且指針加粗，畫面上不顯示準確文字', () => {
    renderReadout(reading({ cents: 1, inTune: true }))
    expect(screen.getByTestId('readout')).toHaveAttribute('data-tone', 'in-tune')
    expect(screen.getByTestId('readout')).toHaveClass('readout--in-tune')
    expect(screen.getByTestId('needle')).toHaveAttribute('data-tone', 'in-tune')
    expect(screen.getByTestId('cue')).not.toHaveTextContent(/In tune|✓/)
  })

  it('有音高但未準確時為紅色', () => {
    renderReadout(reading({ cents: 12, inTune: false }))
    expect(screen.getByTestId('readout')).toHaveAttribute('data-tone', 'off')
    expect(screen.getByTestId('needle')).toHaveAttribute('data-tone', 'off')
  })

  it('沒有音高時不顯示紅色或綠色', () => {
    renderReadout(null)
    expect(screen.getByTestId('readout')).toHaveAttribute('data-tone', 'idle')
    expect(screen.getByTestId('needle')).toHaveAttribute('data-tone', 'idle')
  })

  it('準確狀態仍由螢幕閱讀器的 live 文字讀出', () => {
    vi.useFakeTimers()
    renderReadout(reading({ cents: 1, inTune: true }))
    act(() => vi.advanceTimersByTime(0))
    expect(screen.getByTestId('live')).toHaveTextContent('D3, +1 cents, In tune')
    vi.useRealTimers()
  })

  it('±5 cents 內但未滿維持時間時維持紅色且不顯示方向提示', () => {
    renderReadout(reading({ cents: 2 }))
    expect(screen.getByTestId('readout')).toHaveAttribute('data-tone', 'off')
    expect(screen.getByTestId('cue')).not.toHaveTextContent(/Tune|In tune/)
  })

  it('Chromatic 模式不顯示目標', () => {
    renderReadout(reading({ targetIndex: null, targetName: null }))
    expect(screen.queryByTestId('target')).not.toBeInTheDocument()
  })

  it('提示文字在地化', () => {
    renderReadout(reading({ cents: -20 }), 'zh-Hant')
    expect(screen.getByTestId('cue')).toHaveTextContent('調高')
    expect(screen.getByText('偏低', { exact: false })).toBeInTheDocument()
  })

  it('live 文字區每個間隔最多更新一次', () => {
    vi.useFakeTimers()
    const { rerender } = renderReadout(reading({ cents: -20 }))
    act(() => vi.advanceTimersByTime(0))
    const live = screen.getByTestId('live')
    expect(live).toHaveAttribute('aria-live', 'polite')
    expect(live).toHaveTextContent('D3, −20 cents, Tune up')

    const rerenderWith = (r: Reading) =>
      rerender(
        <I18nProvider initialLang="en">
          <Readout reading={r} />
        </I18nProvider>,
      )
    rerenderWith(reading({ cents: 2 }))
    act(() => vi.advanceTimersByTime(LIVE_INTERVAL_MS / 2))
    expect(live).toHaveTextContent('Tune up')
    act(() => vi.advanceTimersByTime(LIVE_INTERVAL_MS))
    expect(live).toHaveTextContent(/^D3, \+2 cents$/)
    vi.useRealTimers()
  })
})

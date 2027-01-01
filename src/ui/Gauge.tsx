import { cn } from '@/lib/utils'
import { useI18n } from '../data/i18n/context'
import { IN_TUNE_ENTER_CENTS } from '../dsp/inTune'
import type { Tone } from './Readout'

export const GAUGE_RANGE_CENTS = 50
const MAX_ANGLE = 60

/** Needle angle in degrees for an offset, pinned at ±50 cents. */
export function needleAngle(cents: number): number {
  const clamped = Math.max(-GAUGE_RANGE_CENTS, Math.min(GAUGE_RANGE_CENTS, cents))
  return (clamped / GAUGE_RANGE_CENTS) * MAX_ANGLE
}

type Props = { cents: number | null; tone: Tone }

const TICKS = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50]

/**
 * 沒有音高為灰色，非準確為紅色，準確為綠色且加粗。
 * 加粗讓紅綠色盲也能分辨準確狀態，不只靠顏色。
 */
const NEEDLE_CLASS: Record<Tone, string> = {
  idle: 'stroke-muted-foreground stroke-[4] opacity-40',
  off: 'stroke-off-tune stroke-[4]',
  'in-tune': 'stroke-in-tune stroke-[8]',
}
const HUB_CLASS: Record<Tone, string> = {
  idle: 'fill-muted-foreground',
  off: 'fill-off-tune',
  'in-tune': 'fill-in-tune',
}

export function Gauge({ cents, tone }: Props) {
  const { t } = useI18n()
  const angle = cents === null ? 0 : needleAngle(cents)
  return (
    <div className="mx-auto w-[min(100%,420px)] wide:w-[min(100%,340px)] short:w-[min(100%,260px)]">
      <svg
        className="block h-auto w-full"
        viewBox="-110 -105 220 120"
        role="meter"
        aria-label={t('gauge.label')}
        aria-valuemin={-GAUGE_RANGE_CENTS}
        aria-valuemax={GAUGE_RANGE_CENTS}
        aria-valuenow={cents === null ? undefined : Math.round(Math.max(-50, Math.min(50, cents)))}
      >
        {/* 綠色區間對齊進入準確的門檻 */}
        <path
          className="fill-none stroke-in-tune stroke-[8] opacity-35"
          d={arc(-IN_TUNE_ENTER_CENTS, IN_TUNE_ENTER_CENTS, 92)}
        />
        {TICKS.map((c) => {
          const a = (needleAngle(c) * Math.PI) / 180
          const inner = c % 50 === 0 ? 78 : c === 0 ? 76 : 84
          return (
            <line
              key={c}
              className="stroke-muted-foreground stroke-2"
              strokeLinecap="round"
              x1={Math.sin(a) * inner}
              y1={-Math.cos(a) * inner}
              x2={Math.sin(a) * 92}
              y2={-Math.cos(a) * 92}
            />
          )
        })}
        <line
          className={cn('transition-transform duration-[80ms] ease-linear', NEEDLE_CLASS[tone])}
          strokeLinecap="round"
          data-testid="needle"
          data-angle={angle.toFixed(1)}
          data-tone={tone}
          x1={0}
          y1={0}
          x2={0}
          y2={-88}
          transform={`rotate(${angle})`}
        />
        <circle className={HUB_CLASS[tone]} r={5} />
        <text className="fill-muted-foreground text-[11px]" x={-96} y={12} textAnchor="start">
          ♭ {t('gauge.flat')}
        </text>
        <text className="fill-muted-foreground text-[11px]" x={96} y={12} textAnchor="end">
          {t('gauge.sharp')} ♯
        </text>
      </svg>
    </div>
  )
}

function arc(fromCents: number, toCents: number, r: number): string {
  const a1 = (needleAngle(fromCents) * Math.PI) / 180
  const a2 = (needleAngle(toCents) * Math.PI) / 180
  return `M ${Math.sin(a1) * r} ${-Math.cos(a1) * r} A ${r} ${r} 0 0 1 ${Math.sin(a2) * r} ${-Math.cos(a2) * r}`
}

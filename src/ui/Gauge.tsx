import { useI18n } from '../data/i18n/context'

export const GAUGE_RANGE_CENTS = 50
const MAX_ANGLE = 60

/** Needle angle in degrees for an offset, pinned at ±50 cents. */
export function needleAngle(cents: number): number {
  const clamped = Math.max(-GAUGE_RANGE_CENTS, Math.min(GAUGE_RANGE_CENTS, cents))
  return (clamped / GAUGE_RANGE_CENTS) * MAX_ANGLE
}

type Props = { cents: number | null; inTune: boolean }

const TICKS = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50]

export function Gauge({ cents, inTune }: Props) {
  const { t } = useI18n()
  const angle = cents === null ? 0 : needleAngle(cents)
  const className = ['gauge', cents === null ? 'gauge--idle' : '', inTune ? 'gauge--in-tune' : ''].join(' ').trim()

  return (
    <div className={className}>
      <svg
        viewBox="-110 -105 220 120"
        role="meter"
        aria-label={t('gauge.label')}
        aria-valuemin={-GAUGE_RANGE_CENTS}
        aria-valuemax={GAUGE_RANGE_CENTS}
        aria-valuenow={cents === null ? undefined : Math.round(Math.max(-50, Math.min(50, cents)))}
      >
        <path className="gauge-zone" d={arc(-6, 6, 92)} />
        {TICKS.map((c) => {
          const a = (needleAngle(c) * Math.PI) / 180
          const inner = c % 50 === 0 ? 78 : c === 0 ? 76 : 84
          return (
            <line
              key={c}
              className="gauge-tick"
              x1={Math.sin(a) * inner}
              y1={-Math.cos(a) * inner}
              x2={Math.sin(a) * 92}
              y2={-Math.cos(a) * 92}
            />
          )
        })}
        <line
          className="gauge-needle"
          data-testid="needle"
          data-angle={angle.toFixed(1)}
          x1={0}
          y1={0}
          x2={0}
          y2={-88}
          transform={`rotate(${angle})`}
        />
        <circle className="gauge-hub" r={5} />
        <text className="gauge-end" x={-96} y={12} textAnchor="start">
          ♭ {t('gauge.flat')}
        </text>
        <text className="gauge-end" x={96} y={12} textAnchor="end">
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

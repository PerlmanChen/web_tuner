import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import type { MessageKey } from '../data/i18n/catalogs'
import { useI18n } from '../data/i18n/context'
import { IN_TUNE_ENTER_CENTS } from '../dsp/inTune'
import type { Reading } from '../dsp/pipeline'
import { Gauge } from './Gauge'

/** Screen readers get at most one update per interval so the live region is not flooded. */
export const LIVE_INTERVAL_MS = 1000

/** 畫面上只顯示方向提示；準確與否改由顏色與指針粗細表示。 */
export type Cue = 'tuneUp' | 'tuneDown' | null

export function cueFor(cents: number, inTune: boolean): Cue {
  if (inTune) return null
  if (cents < -IN_TUNE_ENTER_CENTS) return 'tuneUp'
  if (cents > IN_TUNE_ENTER_CENTS) return 'tuneDown'
  return null
}

export type Tone = 'idle' | 'in-tune' | 'off'

/** 沒有音高為灰色，準確為綠色，其他為紅色。 */
export function toneFor(reading: Reading | null): Tone {
  if (!reading) return 'idle'
  return reading.inTune ? 'in-tune' : 'off'
}

export function formatCents(cents: number): string {
  const rounded = Math.round(cents)
  if (rounded === 0) return '0'
  return rounded > 0 ? `+${rounded}` : `−${Math.abs(rounded)}`
}

const CUE_KEYS: Record<Exclude<Cue, null>, MessageKey> = {
  tuneUp: 'cue.tuneUp',
  tuneDown: 'cue.tuneDown',
}
const CUE_ARROWS: Record<Exclude<Cue, null>, string> = { tuneUp: '↑', tuneDown: '↓' }
const CUE_CLASS: Record<Exclude<Cue, null>, string> = { tuneUp: 'text-flat', tuneDown: 'text-sharp' }
const NOTE_CLASS: Record<Tone, string> = { idle: '', off: 'text-off-tune', 'in-tune': 'text-in-tune' }

function useThrottled<T>(value: T, intervalMs: number): T {
  const [shown, setShown] = useState(value)
  const lastRef = useRef(0)
  useEffect(() => {
    const now = Date.now()
    const wait = Math.max(0, lastRef.current + intervalMs - now)
    const id = setTimeout(() => {
      lastRef.current = Date.now()
      setShown(value)
    }, wait)
    return () => clearTimeout(id)
  }, [value, intervalMs])
  return shown
}

export function Readout({ reading }: { reading: Reading | null }) {
  const { t } = useI18n()
  const cue = reading ? cueFor(reading.cents, reading.inTune) : null
  const cents = reading ? formatCents(reading.cents) : null
  const tone = toneFor(reading)

  // 畫面上不顯示「準確」，但螢幕閱讀器仍要讀得到。
  const spokenCue = reading?.inTune ? t('cue.inTune') : cue ? t(CUE_KEYS[cue]) : ''
  const liveText = reading
    ? t('readout.live', {
        note: reading.targetName ?? reading.noteName,
        cents: cents!,
        cue: spokenCue,
      }).replace(/[，,]\s*$/, '')
    : ''
  const live = useThrottled(liveText, LIVE_INTERVAL_MS)

  return (
    <div className="text-center" data-testid="readout" data-tone={tone}>
      <Gauge cents={reading?.cents ?? null} tone={tone} />
      <div
        className={cn(
          'text-[clamp(3rem,14vw,6rem)] leading-none font-bold tabular-nums wide:text-[clamp(2.5rem,7vw,4rem)] short:text-[2.25rem]',
          NOTE_CLASS[tone],
        )}
        data-testid="note"
      >
        {reading ? reading.noteName : '–'}
      </div>
      <div className="flex flex-wrap justify-center gap-4 text-muted-foreground tabular-nums">
        <span data-testid="hz">{reading ? t('readout.hz', { hz: reading.hz.toFixed(1) }) : '\u00a0'}</span>
        <span data-testid="cents">{cents !== null ? t('readout.cents', { cents }) : '\u00a0'}</span>
        {reading?.targetName && <span data-testid="target">{t('readout.target', { note: reading.targetName })}</span>}
      </div>
      <div className={cn('min-h-[1.6em] text-xl font-semibold', cue && CUE_CLASS[cue])} data-testid="cue">
        {cue ? (
          <>
            <span aria-hidden="true">{CUE_ARROWS[cue]} </span>
            {t(CUE_KEYS[cue])}
          </>
        ) : (
          '\u00a0'
        )}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true" data-testid="live">
        {live}
      </p>
    </div>
  )
}

import { useEffect, useId, useState } from 'react'
import { useI18n } from '../data/i18n/context'
import { nameToMidi, noteToHz } from '../dsp/note'
import type { ToneHandle } from './useTone'

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const OCTAVES = [1, 2, 3, 4, 5, 6] as const

type Props = { tone: ToneHandle; refA4: number }

/** Tuning-fork style tone, independent of the selected instrument. Defaults to A4. */
export function ReferenceTonePanel({ tone, refA4 }: Props) {
  const { t } = useI18n()
  const ids = useId()
  const [note, setNote] = useState<string>('A')
  const [octave, setOctave] = useState(4)

  const midi = nameToMidi(`${note}${octave}`)!
  const hz = noteToHz(midi, refA4)

  // Changing the note or the reference pitch while playing retunes the running tone.
  useEffect(() => {
    if (tone.playing) tone.setFrequency(hz)
  }, [hz, tone])

  return (
    <section className="tone-panel" aria-labelledby={`${ids}-title`}>
      <h2 id={`${ids}-title`}>{t('tone.title')}</h2>

      <div className="field">
        <label htmlFor={`${ids}-note`}>{t('tone.note')}</label>
        <select id={`${ids}-note`} value={note} onChange={(e) => setNote(e.target.value)}>
          {NOTE_NAMES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor={`${ids}-octave`}>{t('tone.octave')}</label>
        <select id={`${ids}-octave`} value={octave} onChange={(e) => setOctave(Number(e.target.value))}>
          {OCTAVES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        className="tone-play"
        aria-pressed={tone.playing}
        onClick={() => (tone.playing ? tone.stop() : void tone.play(hz))}
      >
        {tone.playing ? t('tone.stop') : t('tone.play')}
      </button>

      <p className="tone-hz" data-testid="tone-hz">
        {`${note}${octave} · ${t('readout.hz', { hz: hz.toFixed(1) })}`}
      </p>

      {tone.playing && <p className="notice">{t('tone.detectionPaused')}</p>}
    </section>
  )
}

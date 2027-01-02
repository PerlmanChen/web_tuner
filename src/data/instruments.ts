import { midiToName, noteToHz, nameToMidi } from '../dsp/note'
import type { MessageKey } from './i18n/catalogs'

export type Tuning = {
  id: string
  /** MIDI note numbers in playing order. */
  strings: number[]
}

export type Instrument = {
  id: string
  nameKey: MessageKey
  /** The instrument's only tuning: its standard tuning. */
  tuning: Tuning
}

/** Suffix of every tuning id; kept so older stored data still resolves. */
export const STANDARD_TUNING = 'standard'

export const tuningId = (instrumentId: string) => `${instrumentId}.${STANDARD_TUNING}`

function instrument(id: string, nameKey: MessageKey, notes: string): Instrument {
  const strings = notes.split(' ').map((n) => {
    const midi = nameToMidi(n)
    if (midi === null) throw new Error(`Invalid note ${n}`)
    return midi
  })
  return { id, nameKey, tuning: { id: tuningId(id), strings } }
}

export const INSTRUMENTS: readonly Instrument[] = [
  instrument('violin', 'instrument.violin', 'G3 D4 A4 E5'),
  instrument('viola', 'instrument.viola', 'C3 G3 D4 A4'),
  instrument('cello', 'instrument.cello', 'C2 G2 D3 A3'),
  instrument('guitar', 'instrument.guitar', 'E2 A2 D3 G3 B3 E4'),
  instrument('ukulele', 'instrument.ukulele', 'G4 C4 E4 A4'),
]

export const DEFAULT_INSTRUMENT_ID = 'violin'

export function findInstrument(id: string): Instrument | undefined {
  return INSTRUMENTS.find((i) => i.id === id)
}

/** Standard tuning of an instrument. */
export function standardTuning(instrument: Instrument): Tuning {
  return instrument.tuning
}

/** String labels for display. */
export function stringLabels(tuning: Tuning): string[] {
  return tuning.strings.map((m) => midiToName(m))
}

export function stringFrequencies(tuning: Tuning, refA4: number): number[] {
  return tuning.strings.map((m) => noteToHz(m, refA4))
}

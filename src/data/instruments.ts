import { midiToName, nameToMidi, noteToHz } from '../dsp/note'
import type { MessageKey } from './i18n/catalogs'

export type Tuning = {
  id: string
  /** i18n key for built-in tunings. */
  nameKey?: MessageKey
  /** User-entered name for custom tunings (never translated). */
  name?: string
  /** MIDI note numbers in playing order. */
  strings: number[]
  builtIn: boolean
}

export type CustomTuning = Tuning & { instrumentId: string; name: string; builtIn: false }

/** Supported pitch range for custom tuning strings. */
export const MIN_PITCH_HZ = 16
export const MAX_PITCH_HZ = 4200

export function isPitchInRange(midi: number, refA4: number): boolean {
  const hz = noteToHz(midi, refA4)
  return Number.isInteger(midi) && hz >= MIN_PITCH_HZ && hz <= MAX_PITCH_HZ
}

export type Instrument = {
  id: string
  nameKey: MessageKey
  tunings: Tuning[]
}

type TuningKeyId<K> = K extends `tuning.${infer Id}` ? Id : never
type BuiltInTuningId = TuningKeyId<MessageKey>

function builtIn(instrumentId: string, tuningId: BuiltInTuningId, notes: string): Tuning {
  const strings = notes.split(' ').map((n) => {
    const midi = nameToMidi(n)
    if (midi === null) throw new Error(`Invalid note ${n}`)
    return midi
  })
  const nameKey = `tuning.${tuningId}` as const satisfies MessageKey
  return { id: `${instrumentId}.${tuningId}`, nameKey, strings, builtIn: true }
}

export const STANDARD_TUNING = 'standard' satisfies BuiltInTuningId

export const INSTRUMENTS: readonly Instrument[] = [
  { id: 'violin', nameKey: 'instrument.violin', tunings: [builtIn('violin', STANDARD_TUNING, 'G3 D4 A4 E5')] },
  { id: 'viola', nameKey: 'instrument.viola', tunings: [builtIn('viola', STANDARD_TUNING, 'C3 G3 D4 A4')] },
  { id: 'cello', nameKey: 'instrument.cello', tunings: [builtIn('cello', STANDARD_TUNING, 'C2 G2 D3 A3')] },
  {
    id: 'guitar',
    nameKey: 'instrument.guitar',
    tunings: [
      builtIn('guitar', STANDARD_TUNING, 'E2 A2 D3 G3 B3 E4'),
      builtIn('guitar', 'dropD', 'D2 A2 D3 G3 B3 E4'),
      builtIn('guitar', 'dadgad', 'D2 A2 D3 G3 A3 D4'),
      builtIn('guitar', 'openG', 'D2 G2 D3 G3 B3 D4'),
      builtIn('guitar', 'halfStepDown', 'Eb2 Ab2 Db3 Gb3 Bb3 Eb4'),
    ],
  },
  {
    id: 'ukulele',
    nameKey: 'instrument.ukulele',
    tunings: [builtIn('ukulele', STANDARD_TUNING, 'G4 C4 E4 A4'), builtIn('ukulele', 'baritone', 'D3 G3 B3 E4')],
  },
]

export const DEFAULT_INSTRUMENT_ID = 'guitar'

export function findInstrument(id: string): Instrument | undefined {
  return INSTRUMENTS.find((i) => i.id === id)
}

/** Standard tuning of an instrument (always the first built-in). */
export function standardTuning(instrument: Instrument): Tuning {
  return instrument.tunings[0]!
}

/** String labels for display; flat spelling is kept for tunings defined with flats. */
export function stringLabels(tuning: Tuning, useFlats = tuning.id.endsWith('.halfStepDown')): string[] {
  return tuning.strings.map((m) => midiToName(m, useFlats))
}

export function stringFrequencies(tuning: Tuning, refA4: number): number[] {
  return tuning.strings.map((m) => noteToHz(m, refA4))
}

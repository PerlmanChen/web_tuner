export const DEFAULT_REF_A4 = 440

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const

export type NoteInfo = {
  /** Nearest equal-tempered MIDI note number. */
  midi: number
  /** Note name with octave, e.g. "A4", "C#3". */
  name: string
  /** Signed offset from the nearest note, in cents. */
  cents: number
}

/** Frequency of a (possibly fractional) MIDI note number. */
export function noteToHz(midi: number, refA4 = DEFAULT_REF_A4): number {
  return refA4 * 2 ** ((midi - 69) / 12)
}

/** Signed distance from `reference` to `hz`, in cents. */
export function centsBetween(hz: number, reference: number): number {
  return 1200 * Math.log2(hz / reference)
}

/** Note name with octave for a MIDI number, e.g. 69 -> "A4". */
export function midiToName(midi: number, useFlats = false): string {
  const names = useFlats ? FLAT_NAMES : SHARP_NAMES
  const pitchClass = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  return `${names[pitchClass]}${octave}`
}

/** Nearest equal-tempered note for a frequency, relative to the reference pitch. */
export function hzToNote(hz: number, refA4 = DEFAULT_REF_A4): NoteInfo {
  const exact = 69 + centsBetween(hz, refA4) / 100
  const midi = Math.round(exact)
  return { midi, name: midiToName(midi), cents: (exact - midi) * 100 }
}

const NAME_RE = /^([A-Ga-g])([#b]?)(-?\d+)$/
const BASE_PITCH_CLASS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** Parse "C#3" / "Eb2" into a MIDI number; returns null when invalid. */
export function nameToMidi(name: string): number | null {
  const match = NAME_RE.exec(name.trim())
  if (!match) return null
  const [, letter, accidental, octave] = match
  const base = BASE_PITCH_CLASS[letter!.toUpperCase()]
  if (base === undefined) return null
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0
  return base + shift + (Number(octave) + 1) * 12
}

export const RAMP_SECONDS = 0.02
export const TONE_GAIN = 0.3

export type ToneHooks = {
  /** Called before the tone becomes audible (e.g. suspend pitch detection). */
  onStart?: () => void
  /** Called once the fade-out has finished (e.g. resume pitch detection). */
  onEnd?: () => void
}

export type ToneGenerator = {
  readonly playing: boolean
  play(hz: number): void
  setFrequency(hz: number): void
  stop(): void
}

/** Sine oscillator into a gain node with ~20 ms linear fades to avoid clicks. */
export function createToneGenerator(ctx: AudioContext, hooks: ToneHooks = {}): ToneGenerator {
  let current: { osc: OscillatorNode; gain: GainNode } | null = null

  const stop = () => {
    if (!current) return
    const { osc, gain } = current
    current = null
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(0, now + RAMP_SECONDS)
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
      if (!current) hooks.onEnd?.()
    }
    osc.stop(now + RAMP_SECONDS)
  }

  return {
    get playing() {
      return current !== null
    },
    play(hz) {
      const wasPlaying = current !== null
      stop()
      if (!wasPlaying) hooks.onStart?.()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const now = ctx.currentTime
      osc.type = 'sine'
      osc.frequency.setValueAtTime(hz, now)
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(TONE_GAIN, now + RAMP_SECONDS)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      current = { osc, gain }
    },
    setFrequency(hz) {
      current?.osc.frequency.setValueAtTime(hz, ctx.currentTime)
    },
    stop,
  }
}

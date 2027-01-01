import { useCallback, useEffect, useRef, useState } from 'react'
import { getAudioContext } from '../audio/context'
import { createToneGenerator, type ToneGenerator } from '../audio/tone'

export type ToneDeps = { getAudioContext: typeof getAudioContext }

export type ToneHandle = {
  playing: boolean
  /** Must be called from a user gesture so mobile autoplay policies allow it. */
  play(hz: number): Promise<void>
  setFrequency(hz: number): void
  stop(): void
}

type Options = {
  /** Called when the tone starts, to suspend pitch detection. */
  onStart?: () => void
  /** Called once the fade-out finished, to resume pitch detection. */
  onEnd?: () => void
}

export function useTone(options: Options = {}, deps: ToneDeps = { getAudioContext }): ToneHandle {
  const [playing, setPlaying] = useState(false)
  const generatorRef = useRef<ToneGenerator | null>(null)
  // Hooks are read through a ref so the generator survives re-renders.
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  const play = useCallback(
    async (hz: number) => {
      const ctx = await deps.getAudioContext()
      generatorRef.current ??= createToneGenerator(ctx, {
        onStart: () => optionsRef.current.onStart?.(),
        onEnd: () => {
          optionsRef.current.onEnd?.()
          setPlaying(false)
        },
      })
      generatorRef.current.play(hz)
      setPlaying(true)
    },
    [deps],
  )

  const stop = useCallback(() => {
    generatorRef.current?.stop()
  }, [])

  const setFrequency = useCallback((hz: number) => {
    generatorRef.current?.setFrequency(hz)
  }, [])

  useEffect(() => () => generatorRef.current?.stop(), [])

  return { playing, play, setFrequency, stop }
}

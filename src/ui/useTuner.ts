import { useCallback, useEffect, useRef, useState } from 'react'
import { getAudioContext } from '../audio/context'
import {
  type FrameLoop,
  MicError,
  type MicErrorKind,
  type MicInput,
  openMic,
  startFrameLoop,
  toMicError,
} from '../audio/mic'
import { createPipeline, type Pipeline, type PipelineConfig, type Reading } from '../dsp/pipeline'

export type TunerStatus = 'idle' | 'starting' | 'listening' | 'error'

export type TunerDeps = {
  getAudioContext: typeof getAudioContext
  openMic: typeof openMic
  startFrameLoop: typeof startFrameLoop
}

const defaultDeps: TunerDeps = { getAudioContext, openMic, startFrameLoop }

export type Tuner = {
  status: TunerStatus
  error: MicErrorKind | null
  reading: Reading | null
  /** Must be called from a user gesture (click/tap). */
  start(): Promise<void>
  stop(): void
  /** Pause/resume detection, e.g. while the reference tone plays. */
  pauseDetection(): void
  resumeDetection(): void
}

export function useTuner(config: PipelineConfig, deps: TunerDeps = defaultDeps): Tuner {
  const [status, setStatus] = useState<TunerStatus>('idle')
  const [error, setError] = useState<MicErrorKind | null>(null)
  const [reading, setReading] = useState<Reading | null>(null)

  const pipelineRef = useRef<Pipeline | null>(null)
  const micRef = useRef<MicInput | null>(null)
  const loopRef = useRef<FrameLoop | null>(null)
  const sessionRef = useRef(0)
  const pausedRef = useRef(false)

  pipelineRef.current ??= createPipeline(config)

  const { refA4, tuning, manualString } = config
  useEffect(() => {
    const pipeline = pipelineRef.current!
    pipeline.configure({ refA4, tuning, manualString })
    const mic = micRef.current
    if (mic) mic.setFrameSize(pipeline.detection(mic.sampleRate).frameSize)
  }, [refA4, tuning, manualString])

  const teardown = useCallback(() => {
    loopRef.current?.stop()
    micRef.current?.stop()
    loopRef.current = null
    micRef.current = null
    pipelineRef.current?.reset()
    setReading(null)
  }, [])

  const stop = useCallback(() => {
    sessionRef.current++
    teardown()
    setStatus('idle')
  }, [teardown])

  const start = useCallback(async () => {
    const session = ++sessionRef.current
    teardown()
    setError(null)
    setStatus('starting')
    try {
      const ctx = await deps.getAudioContext().catch((e: unknown) => {
        throw new MicError('unsupported', e)
      })
      if (session !== sessionRef.current) return
      const pipeline = pipelineRef.current!
      const mic = await deps.openMic(ctx, pipeline.detection(ctx.sampleRate).frameSize)
      if (session !== sessionRef.current) {
        mic.stop()
        return
      }
      micRef.current = mic
      loopRef.current = deps.startFrameLoop(mic.analyser, (frame, ts) => {
        setReading(pipeline.process(frame, mic.sampleRate, ts))
      })
      if (pausedRef.current) loopRef.current.suspend()
      setStatus('listening')
    } catch (e) {
      if (session !== sessionRef.current) return
      setError(toMicError(e).kind)
      setStatus('error')
    }
  }, [deps, teardown])

  const pauseDetection = useCallback(() => {
    pausedRef.current = true
    loopRef.current?.suspend()
    pipelineRef.current?.reset()
    setReading(null)
  }, [])

  const resumeDetection = useCallback(() => {
    pausedRef.current = false
    loopRef.current?.resume()
  }, [])

  useEffect(
    () => () => {
      sessionRef.current++
      loopRef.current?.stop()
      micRef.current?.stop()
    },
    [],
  )

  return { status, error, reading, start, stop, pauseDetection, resumeDetection }
}

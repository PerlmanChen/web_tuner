import { vi } from 'vitest'
import type { MicInput } from '../audio/mic'

/** Minimal Web Audio / media doubles for adapter tests (jsdom has no Web Audio). */

export function fakeTrack(): MediaStreamTrack {
  return { stop: vi.fn(), kind: 'audio' } as unknown as MediaStreamTrack
}

export function fakeStream(tracks: MediaStreamTrack[] = [fakeTrack()]): MediaStream {
  return {
    getTracks: () => tracks,
    getAudioTracks: () => tracks.filter((t) => t.kind === 'audio'),
  } as unknown as MediaStream
}

export function fakeMediaDevices(getUserMedia: MediaDevices['getUserMedia']): MediaDevices {
  return { getUserMedia } as unknown as MediaDevices
}

export type FakeAnalyser = AnalyserNode & { fill: number }

export function fakeAnalyser(): FakeAnalyser {
  const analyser = {
    fftSize: 2048,
    smoothingTimeConstant: 0.8,
    fill: 0,
    connect: vi.fn(),
    disconnect: vi.fn(),
    getFloatTimeDomainData: vi.fn((buf: Float32Array) => buf.fill(analyser.fill)),
  }
  return analyser as unknown as FakeAnalyser
}

export function fakeAudioContext(overrides: Partial<Record<string, unknown>> = {}) {
  const analyser = fakeAnalyser()
  const source = { connect: vi.fn(), disconnect: vi.fn() }
  const ctx = {
    sampleRate: 48000,
    state: 'running',
    resume: vi.fn(async () => undefined),
    createAnalyser: vi.fn(() => analyser),
    createMediaStreamSource: vi.fn(() => source),
    ...overrides,
  }
  return { ctx: ctx as unknown as AudioContext, analyser, source }
}

/** Manual requestAnimationFrame replacement. */
export function manualScheduler() {
  let next = 1
  const pending = new Map<number, (t: number) => void>()
  return {
    request: (cb: (t: number) => void) => {
      const id = next++
      pending.set(id, cb)
      return id
    },
    cancel: (id: number) => void pending.delete(id),
    get pendingCount() {
      return pending.size
    },
    flush(t: number) {
      const cbs = [...pending.values()]
      pending.clear()
      cbs.forEach((cb) => cb(t))
    },
  }
}

/** Fake microphone pipeline for UI tests; push frames with `emit`. */
export function fakeTunerDeps(options: { openMicError?: unknown; contextError?: unknown; sampleRate?: number } = {}) {
  const sampleRate = options.sampleRate ?? 48000
  const { ctx } = fakeAudioContext({ sampleRate })
  let onFrame: ((frame: Float32Array, ts: number) => void) | null = null
  const loop = { stop: vi.fn() }
  const mic = { analyser: fakeAnalyser(), sampleRate, setFrameSize: vi.fn(), stop: vi.fn() }

  const deps = {
    getAudioContext: vi.fn(async () => {
      if (options.contextError) throw options.contextError
      return ctx
    }),
    openMic: vi.fn(async () => {
      if (options.openMicError) throw options.openMicError
      return mic as unknown as MicInput
    }),
    startFrameLoop: vi.fn((_: AnalyserNode, cb: (frame: Float32Array, ts: number) => void) => {
      onFrame = cb
      return loop
    }),
  }
  return {
    deps,
    ctx,
    mic,
    loop,
    emit(frame: Float32Array, ts: number) {
      if (!onFrame) throw new Error('frame loop not started')
      onFrame(frame, ts)
    },
    sine(freq: number, size = 2048, amp = 0.4) {
      return Float32Array.from({ length: size }, (_, i) => amp * Math.sin((2 * Math.PI * freq * i) / sampleRate))
    },
  }
}

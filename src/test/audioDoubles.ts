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

export type FakeParam = AudioParam & { events: Array<[string, number, number]> }

export function fakeParam(initial = 0): FakeParam {
  const events: Array<[string, number, number]> = []
  return {
    value: initial,
    events,
    setValueAtTime: vi.fn((v: number, t: number) => events.push(['set', v, t])),
    linearRampToValueAtTime: vi.fn((v: number, t: number) => events.push(['ramp', v, t])),
    cancelScheduledValues: vi.fn((t: number) => events.push(['cancel', 0, t])),
  } as unknown as FakeParam
}

export function fakeOscillator() {
  return {
    type: 'sine',
    frequency: fakeParam(440),
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as null | (() => void),
  }
}

export function fakeAudioContext(overrides: Partial<Record<string, unknown>> = {}) {
  const analyser = fakeAnalyser()
  const oscillators: ReturnType<typeof fakeOscillator>[] = []
  const gains: Array<{ gain: FakeParam; connect: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }> = []
  const source = { connect: vi.fn(), disconnect: vi.fn() }
  const ctx = {
    sampleRate: 48000,
    currentTime: 1,
    state: 'running',
    destination: {},
    resume: vi.fn(async () => undefined),
    createAnalyser: vi.fn(() => analyser),
    createMediaStreamSource: vi.fn(() => source),
    createOscillator: vi.fn(() => {
      const o = fakeOscillator()
      oscillators.push(o)
      return o
    }),
    createGain: vi.fn(() => {
      const g = { gain: fakeParam(1), connect: vi.fn(), disconnect: vi.fn() }
      gains.push(g)
      return g
    }),
    ...overrides,
  }
  return { ctx: ctx as unknown as AudioContext, analyser, source, oscillators, gains }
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
  const { ctx, oscillators, gains } = fakeAudioContext({ sampleRate })
  let onFrame: ((frame: Float32Array, ts: number) => void) | null = null
  const loop = { suspended: false, suspend: vi.fn(), resume: vi.fn(), stop: vi.fn() }
  loop.suspend.mockImplementation(() => void (loop.suspended = true))
  loop.resume.mockImplementation(() => void (loop.suspended = false))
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
    oscillators,
    gains,
    emit(frame: Float32Array, ts: number) {
      if (!onFrame) throw new Error('frame loop not started')
      onFrame(frame, ts)
    },
    sine(freq: number, size = 2048, amp = 0.4) {
      return Float32Array.from({ length: size }, (_, i) => amp * Math.sin((2 * Math.PI * freq * i) / sampleRate))
    },
  }
}

export type MicErrorKind = 'permissionDenied' | 'noDevice' | 'unsupported' | 'unknown'

export class MicError extends Error {
  readonly kind: MicErrorKind
  constructor(kind: MicErrorKind, cause?: unknown) {
    super(kind, { cause })
    this.name = 'MicError'
    this.kind = kind
  }
}

/** Raw input: tuners need the untouched signal. */
export const MIC_CONSTRAINTS: MediaStreamConstraints = {
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  video: false,
}

export function toMicError(error: unknown): MicError {
  if (error instanceof MicError) return error
  const name = typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : ''
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
    case 'PermissionDeniedError':
      return new MicError('permissionDenied', error)
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
    case 'NotReadableError':
      return new MicError('noDevice', error)
    default:
      return new MicError('unknown', error)
  }
}

export type MicInput = {
  analyser: AnalyserNode
  sampleRate: number
  setFrameSize(size: number): void
  stop(): void
}

/** Opens the microphone and connects it to an AnalyserNode (not to the speakers). */
export async function openMic(
  ctx: AudioContext,
  frameSize: number,
  mediaDevices: MediaDevices | undefined = globalThis.navigator?.mediaDevices,
): Promise<MicInput> {
  if (!mediaDevices?.getUserMedia) throw new MicError('unsupported')

  let stream: MediaStream
  try {
    stream = await mediaDevices.getUserMedia(MIC_CONSTRAINTS)
  } catch (error) {
    throw toMicError(error)
  }
  if (stream.getAudioTracks().length === 0) {
    stream.getTracks().forEach((t) => t.stop())
    throw new MicError('noDevice')
  }

  const source = ctx.createMediaStreamSource(stream)
  const analyser = ctx.createAnalyser()
  analyser.fftSize = frameSize
  analyser.smoothingTimeConstant = 0
  source.connect(analyser)

  return {
    analyser,
    sampleRate: ctx.sampleRate,
    setFrameSize(size) {
      analyser.fftSize = size
    },
    stop() {
      source.disconnect()
      analyser.disconnect()
      stream.getTracks().forEach((t) => t.stop())
    },
  }
}

export type FrameCallback = (frame: Float32Array, timestampMs: number) => void

export type Scheduler = {
  request(cb: (timestampMs: number) => void): number
  cancel(id: number): void
}

const rafScheduler: Scheduler = {
  request: (cb) => requestAnimationFrame(cb),
  cancel: (id) => cancelAnimationFrame(id),
}

export type FrameLoop = {
  suspend(): void
  resume(): void
  stop(): void
  readonly suspended: boolean
}

/** Polls the analyser once per animation frame while not suspended. */
export function startFrameLoop(
  analyser: AnalyserNode,
  onFrame: FrameCallback,
  scheduler: Scheduler = rafScheduler,
): FrameLoop {
  let buffer = new Float32Array(analyser.fftSize)
  let handle: number | null = null
  let suspended = false
  let stopped = false

  const tick = (timestampMs: number) => {
    handle = null
    if (stopped || suspended) return
    if (buffer.length !== analyser.fftSize) buffer = new Float32Array(analyser.fftSize)
    analyser.getFloatTimeDomainData(buffer)
    onFrame(buffer, timestampMs)
    handle = scheduler.request(tick)
  }
  const schedule = () => {
    if (handle === null && !stopped && !suspended) handle = scheduler.request(tick)
  }
  const cancel = () => {
    if (handle !== null) scheduler.cancel(handle)
    handle = null
  }

  schedule()
  return {
    get suspended() {
      return suspended
    },
    suspend() {
      suspended = true
      cancel()
    },
    resume() {
      suspended = false
      schedule()
    },
    stop() {
      stopped = true
      cancel()
    },
  }
}

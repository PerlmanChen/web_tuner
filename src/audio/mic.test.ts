import { getAudioContext, resetAudioContextForTests } from './context'
import { MIC_CONSTRAINTS, MicError, openMic, startFrameLoop, toMicError } from './mic'
import { fakeAudioContext, fakeMediaDevices, fakeStream, fakeTrack, manualScheduler } from '../test/audioDoubles'

const domError = (name: string) => Object.assign(new Error(name), { name })

describe('openMic', () => {
  it('要求音訊時關閉 echo cancellation、noise suppression 與 AGC', async () => {
    const getUserMedia = vi.fn(async () => fakeStream())
    const { ctx, analyser, source } = fakeAudioContext()
    const mic = await openMic(ctx, 2048, fakeMediaDevices(getUserMedia))

    expect(getUserMedia).toHaveBeenCalledWith(MIC_CONSTRAINTS)
    expect(MIC_CONSTRAINTS.audio).toEqual({ echoCancellation: false, noiseSuppression: false, autoGainControl: false })
    expect(source.connect).toHaveBeenCalledWith(analyser)
    expect(analyser.fftSize).toBe(2048)
    expect(analyser.smoothingTimeConstant).toBe(0)
    expect(mic.sampleRate).toBe(48000)
  })

  it('不會把麥克風接到喇叭', async () => {
    const { ctx, analyser } = fakeAudioContext()
    await openMic(ctx, 2048, fakeMediaDevices(async () => fakeStream()))
    expect(analyser.connect).not.toHaveBeenCalled()
  })

  it('可調整 frame 大小，stop 時釋放裝置', async () => {
    const track = fakeTrack()
    const { ctx, analyser, source } = fakeAudioContext()
    const mic = await openMic(ctx, 2048, fakeMediaDevices(async () => fakeStream([track])))
    mic.setFrameSize(4096)
    expect(analyser.fftSize).toBe(4096)
    mic.stop()
    expect(track.stop).toHaveBeenCalled()
    expect(source.disconnect).toHaveBeenCalled()
  })

  it.each([
    ['NotAllowedError', 'permissionDenied'],
    ['SecurityError', 'permissionDenied'],
    ['NotFoundError', 'noDevice'],
    ['NotReadableError', 'noDevice'],
    ['OverconstrainedError', 'noDevice'],
    ['AbortError', 'unknown'],
  ])('%s 對應到 %s', async (name, kind) => {
    const { ctx } = fakeAudioContext()
    const devices = fakeMediaDevices(async () => {
      throw domError(name)
    })
    await expect(openMic(ctx, 2048, devices)).rejects.toMatchObject({ kind })
  })

  it('stream 沒有音訊軌時回報 noDevice', async () => {
    const video = { stop: vi.fn(), kind: 'video' } as unknown as MediaStreamTrack
    const { ctx } = fakeAudioContext()
    await expect(openMic(ctx, 2048, fakeMediaDevices(async () => fakeStream([video])))).rejects.toMatchObject({
      kind: 'noDevice',
    })
    expect(video.stop).toHaveBeenCalled()
  })

  it('沒有 mediaDevices 時回報 unsupported', async () => {
    const { ctx } = fakeAudioContext()
    await expect(openMic(ctx, 2048, undefined)).rejects.toMatchObject({ kind: 'unsupported' })
  })
})

describe('toMicError', () => {
  it('原樣傳遞 MicError 並處理非 Error 值', () => {
    const e = new MicError('noDevice')
    expect(toMicError(e)).toBe(e)
    expect(toMicError('boom').kind).toBe('unknown')
    expect(toMicError(null).kind).toBe('unknown')
  })
})

describe('getAudioContext', () => {
  afterEach(() => {
    resetAudioContextForTests()
    vi.unstubAllGlobals()
  })

  it('只建立一個共用 context，suspended 時 resume', async () => {
    const resume = vi.fn(async () => undefined)
    const Ctor = vi.fn(function (this: Record<string, unknown>) {
      this.state = 'suspended'
      this.resume = resume
    })
    vi.stubGlobal('AudioContext', Ctor)
    const a = await getAudioContext()
    const b = await getAudioContext()
    expect(a).toBe(b)
    expect(Ctor).toHaveBeenCalledTimes(1)
    expect(resume).toHaveBeenCalled()
  })

  it('退回 webkitAudioContext，沒有 Web Audio 時失敗', async () => {
    vi.stubGlobal('AudioContext', undefined)
    vi.stubGlobal('webkitAudioContext', function (this: Record<string, unknown>) {
      this.state = 'running'
    })
    await expect(getAudioContext()).resolves.toBeDefined()
    resetAudioContextForTests()
    vi.stubGlobal('webkitAudioContext', undefined)
    await expect(getAudioContext()).rejects.toThrow('Web Audio is not supported')
  })
})

describe('startFrameLoop', () => {
  it('每個 animation frame 送出一個 frame 與其 timestamp', () => {
    const { analyser } = fakeAudioContext()
    analyser.fill = 0.25
    const scheduler = manualScheduler()
    const onFrame = vi.fn()
    startFrameLoop(analyser, onFrame, scheduler)

    scheduler.flush(16)
    scheduler.flush(33)
    expect(onFrame).toHaveBeenCalledTimes(2)
    const [frame, ts] = onFrame.mock.calls[1]!
    expect(ts).toBe(33)
    expect((frame as Float32Array)[0]).toBe(0.25)
    expect((frame as Float32Array).length).toBe(2048)
  })

  it('跟隨 analyser frame 大小變化', () => {
    const { analyser } = fakeAudioContext()
    const scheduler = manualScheduler()
    const onFrame = vi.fn()
    startFrameLoop(analyser, onFrame, scheduler)
    analyser.fftSize = 4096
    scheduler.flush(16)
    expect((onFrame.mock.calls[0]![0] as Float32Array).length).toBe(4096)
  })

  it('停止後取消排程且不再讀取 frame', () => {
    const { analyser } = fakeAudioContext()
    const scheduler = manualScheduler()
    const onFrame = vi.fn()
    const loop = startFrameLoop(analyser, onFrame, scheduler)

    scheduler.flush(16)
    expect(onFrame).toHaveBeenCalledTimes(1)
    expect(scheduler.pendingCount).toBe(1)

    loop.stop()
    expect(scheduler.pendingCount).toBe(0)
    loop.stop()
    expect(onFrame).toHaveBeenCalledTimes(1)
  })

  it('在 frame 回呼中停止時，下一次排程不會再讀取', () => {
    const { analyser } = fakeAudioContext()
    const scheduler = manualScheduler()
    let loop: ReturnType<typeof startFrameLoop> | null = null
    const onFrame = vi.fn(() => loop?.stop())
    loop = startFrameLoop(analyser, onFrame, scheduler)

    scheduler.flush(16)
    scheduler.flush(33)
    expect(onFrame).toHaveBeenCalledTimes(1)
  })

  it('預設使用 requestAnimationFrame', () => {
    const raf = vi.fn(() => 7)
    const caf = vi.fn()
    vi.stubGlobal('requestAnimationFrame', raf)
    vi.stubGlobal('cancelAnimationFrame', caf)
    const loop = startFrameLoop(fakeAudioContext().analyser, vi.fn())
    loop.stop()
    expect(raf).toHaveBeenCalled()
    expect(caf).toHaveBeenCalledWith(7)
    vi.unstubAllGlobals()
  })
})

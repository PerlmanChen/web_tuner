import { act, renderHook } from '@testing-library/react'
import { findInstrument, type Tuning } from '../data/instruments'
import type { PipelineConfig } from '../dsp/pipeline'
import { fakeTunerDeps } from '../test/audioDoubles'
import { useTuner } from './useTuner'

const chromatic: PipelineConfig = { refA4: 440, tuning: null, manualString: null }

function setup(config = chromatic, fake = fakeTunerDeps()) {
  const hook = renderHook((c: PipelineConfig) => useTuner(c, fake.deps), { initialProps: config })
  return { ...hook, fake }
}

describe('useTuner', () => {
  it('聆聽時由 frame 產生讀數', async () => {
    const { result, fake } = setup()
    await act(() => result.current.start())
    expect(result.current.status).toBe('listening')
    act(() => fake.emit(fake.sine(440), 0))
    expect(result.current.reading?.noteName).toBe('A4')
  })

  it('可暫停與恢復偵測', async () => {
    const { result, fake } = setup()
    act(() => result.current.pauseDetection())
    await act(() => result.current.start())
    expect(fake.loop.suspend).toHaveBeenCalled()

    act(() => result.current.resumeDetection())
    expect(fake.loop.resume).toHaveBeenCalled()
    act(() => fake.emit(fake.sine(440), 0))
    act(() => result.current.pauseDetection())
    expect(result.current.reading).toBeNull()
  })

  it('調弦需要更低範圍時加大 analyser frame', async () => {
    const { result, fake, rerender } = setup()
    await act(() => result.current.start())
    const low: Tuning = { id: 'x', name: 'x', strings: [28, 45, 50, 55, 59, 64], builtIn: false }
    rerender({ ...chromatic, tuning: low })
    expect(fake.mic.setFrameSize).toHaveBeenLastCalledWith(4096)
    rerender({ ...chromatic, tuning: findInstrument('guitar')!.tunings[0]! })
    expect(fake.mic.setFrameSize).toHaveBeenLastCalledWith(2048)
  })

  it('按下 stop 後才回來的麥克風會被丟棄', async () => {
    const fake = fakeTunerDeps()
    let resolveMic: (m: unknown) => void = () => undefined
    fake.deps.openMic.mockImplementationOnce(() => new Promise((r) => (resolveMic = r as never)))
    const { result } = setup(chromatic, fake)

    let pending: Promise<void> = Promise.resolve()
    act(() => {
      pending = result.current.start()
    })
    expect(result.current.status).toBe('starting')
    await vi.waitFor(() => expect(fake.deps.openMic).toHaveBeenCalled())
    act(() => result.current.stop())
    await act(async () => {
      resolveMic(fake.mic)
      await pending
    })
    expect(fake.mic.stop).toHaveBeenCalled()
    expect(fake.deps.startFrameLoop).not.toHaveBeenCalled()
    expect(result.current.status).toBe('idle')
  })

  it('AudioContext 就緒前就停止則不開啟麥克風', async () => {
    const { result, fake } = setup()
    let pending: Promise<void> = Promise.resolve()
    act(() => {
      pending = result.current.start()
    })
    act(() => result.current.stop())
    await act(() => pending)
    expect(fake.deps.openMic).not.toHaveBeenCalled()
  })

  it('忽略已被取代的 start 所產生的錯誤', async () => {
    const fake = fakeTunerDeps()
    let rejectMic: (e: unknown) => void = () => undefined
    fake.deps.openMic.mockImplementationOnce(() => new Promise((_, r) => (rejectMic = r)))
    const { result } = setup(chromatic, fake)
    let pending: Promise<void> = Promise.resolve()
    act(() => {
      pending = result.current.start()
    })
    await vi.waitFor(() => expect(fake.deps.openMic).toHaveBeenCalled())
    act(() => result.current.stop())
    await act(async () => {
      rejectMic(new Error('late'))
      await pending
    })
    expect(result.current.status).toBe('idle')
    expect(result.current.error).toBeNull()
  })
})

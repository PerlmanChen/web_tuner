import { fakeAudioContext, manualScheduler } from '../test/audioDoubles'
import { startFrameLoop } from './mic'
import { createToneGenerator, RAMP_SECONDS, TONE_GAIN } from './tone'

describe('createToneGenerator', () => {
  it('plays a sine at the given frequency with a gain ramp up', () => {
    const { ctx, oscillators, gains } = fakeAudioContext()
    const tone = createToneGenerator(ctx)
    tone.play(432)

    const osc = oscillators[0]!
    expect(osc.type).toBe('sine')
    expect(osc.frequency.events).toEqual([['set', 432, 1]])
    expect(osc.start).toHaveBeenCalledWith(1)
    expect(gains[0]!.gain.events).toEqual([
      ['set', 0, 1],
      ['ramp', TONE_GAIN, 1 + RAMP_SECONDS],
    ])
    expect(gains[0]!.connect).toHaveBeenCalledWith(ctx.destination)
    expect(tone.playing).toBe(true)
  })

  it('ramps the gain down before stopping', () => {
    const { ctx, oscillators, gains } = fakeAudioContext()
    const tone = createToneGenerator(ctx)
    tone.play(440)
    tone.stop()

    const events = gains[0]!.gain.events
    expect(events.at(-1)).toEqual(['ramp', 0, 1 + RAMP_SECONDS])
    expect(oscillators[0]!.stop).toHaveBeenCalledWith(1 + RAMP_SECONDS)
    expect(tone.playing).toBe(false)
    tone.stop() // no-op
    expect(oscillators[0]!.stop).toHaveBeenCalledTimes(1)
  })

  it('changes frequency while playing and ignores it when idle', () => {
    const { ctx, oscillators } = fakeAudioContext()
    const tone = createToneGenerator(ctx)
    tone.setFrequency(500)
    tone.play(440)
    tone.setFrequency(277.18)
    expect(oscillators[0]!.frequency.events.at(-1)).toEqual(['set', 277.18, 1])
  })

  it('suspends detection while the tone plays and resumes after the fade-out', () => {
    const { ctx, analyser, oscillators } = fakeAudioContext()
    const scheduler = manualScheduler()
    const onFrame = vi.fn()
    const loop = startFrameLoop(analyser, onFrame, scheduler)
    const tone = createToneGenerator(ctx, { onStart: loop.suspend, onEnd: loop.resume })

    tone.play(440)
    expect(loop.suspended).toBe(true)
    scheduler.flush(16)
    expect(onFrame).not.toHaveBeenCalled()

    tone.stop()
    expect(loop.suspended).toBe(true)
    oscillators[0]!.onended!()
    expect(loop.suspended).toBe(false)
    scheduler.flush(33)
    expect(onFrame).toHaveBeenCalledTimes(1)
  })

  it('switching notes keeps detection suspended', () => {
    const { ctx, oscillators } = fakeAudioContext()
    const onStart = vi.fn()
    const onEnd = vi.fn()
    const tone = createToneGenerator(ctx, { onStart, onEnd })
    tone.play(440)
    tone.play(220)
    oscillators[0]!.onended!()
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(onEnd).not.toHaveBeenCalled()
    expect(tone.playing).toBe(true)
  })
})

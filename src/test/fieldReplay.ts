import { readFileSync } from 'node:fs'
import { findInstrument, standardTuning } from '../data/instruments'
import { createPipeline, type Reading } from '../dsp/pipeline'

/** 實機測試錄下的一筆畫面讀數（每 100 ms 一筆）。 */
export type FieldSample = {
  t: number
  tone: 'idle' | 'in-tune' | 'off'
  note: string
  hz: string
  cents: string
  target: string
  cue: string
}

export type ReplayFrame = { t: number; reading: Reading | null }

export function loadFieldSamples(path: string): FieldSample[] {
  return readFileSync(path, 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as FieldSample)
}

const parseHz = (text: string) => {
  const match = /([\d.]+)/.exec(text)
  return match ? Number(match[1]) : null
}

/**
 * 把實測的音高軌跡重建成訊號再餵給 pipeline。
 * 錄下的是畫面讀數而非原始音訊，所以這裡重播的是「音高隨時間的變化與斷訊」，
 * 用來回歸測試時序行為（斷訊保留、遲滯、選弦、變綠時間），不是偵測器對真實音色的表現。
 */
export function replayField(
  samples: readonly FieldSample[],
  options: { instrumentId?: string; refA4?: number; sampleRate?: number; fps?: number } = {},
): ReplayFrame[] {
  const { instrumentId = 'violin', refA4 = 440, sampleRate = 48000, fps = 60 } = options
  const tuning = standardTuning(findInstrument(instrumentId)!)
  const pipeline = createPipeline({ refA4, tuning, manualString: null })
  const { frameSize } = pipeline.detection(sampleRate)

  const frameMs = 1000 / fps
  const end = samples.at(-1)!.t
  const frames: ReplayFrame[] = []
  let index = 0
  let phase = 0

  for (let t = 0; t <= end; t += frameMs) {
    while (index + 1 < samples.length && samples[index + 1]!.t <= t) index++
    const sample = samples[index]!
    const hz = sample.tone === 'idle' ? null : parseHz(sample.hz)

    const frame = new Float32Array(frameSize)
    if (hz !== null) {
      const step = (2 * Math.PI * hz) / sampleRate
      for (let i = 0; i < frameSize; i++) frame[i] = 0.3 * Math.sin(phase + step * i)
      // 相位延續到下一個 frame，避免每個 frame 開頭都是不連續點
      phase = (phase + step * sampleRate * (frameMs / 1000)) % (2 * Math.PI)
    }
    frames.push({ t, reading: pipeline.process(frame, sampleRate, t) })
  }
  return frames
}

export type Segment = { start: number; end: number; frames: ReplayFrame[] }

/** 以「連續有讀數」切段；短於 gapMs 的空白視為同一段。 */
export function segments(frames: readonly ReplayFrame[], gapMs = 300): Segment[] {
  const out: Segment[] = []
  let current: Segment | null = null
  let lastVoiced = -Infinity
  for (const frame of frames) {
    if (!frame.reading) continue
    if (!current || frame.t - lastVoiced > gapMs) {
      current = { start: frame.t, end: frame.t, frames: [] }
      out.push(current)
    }
    current.frames.push(frame)
    current.end = frame.t
    lastVoiced = frame.t
  }
  return out
}

/** 找出包含時間點 t（ms）的段落。 */
export function segmentAt(all: readonly Segment[], t: number): Segment {
  const found = all.find((s) => s.start <= t && t <= s.end)
  if (!found) throw new Error(`no segment at ${t} ms`)
  return found
}

/** 段落中出現最多次的音名。 */
export function dominantNote(segment: Segment): string {
  const counts = new Map<string, number>()
  for (const f of segment.frames) counts.set(f.reading!.noteName, (counts.get(f.reading!.noteName) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]![0]
}

/**
 * 從偏差第一次進入 ±enterCents 起算，到變綠所花的時間（ms）；沒變綠回傳 null。
 * 不從段落開頭算，因為起音常偏高，那段時間不屬於維持時間。
 */
export function timeToInTune(segment: Segment, enterCents = 5): number | null {
  const entered = segment.frames.find((f) => Math.abs(f.reading!.cents) <= enterCents)
  const green = segment.frames.find((f) => f.reading!.inTune)
  return entered && green ? green.t - entered.t : null
}

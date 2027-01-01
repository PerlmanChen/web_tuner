type AudioContextCtor = new () => AudioContext

let shared: AudioContext | null = null

function resolveCtor(): AudioContextCtor | undefined {
  const w = globalThis as typeof globalThis & { webkitAudioContext?: AudioContextCtor }
  return globalThis.AudioContext ?? w.webkitAudioContext
}

/**
 * Returns the shared AudioContext, creating and resuming it on first use.
 * Call from inside a user gesture handler so iOS Safari allows audio.
 */
export async function getAudioContext(): Promise<AudioContext> {
  if (!shared || shared.state === 'closed') {
    const Ctor = resolveCtor()
    if (!Ctor) throw new Error('Web Audio is not supported')
    shared = new Ctor()
  }
  if (shared.state === 'suspended') await shared.resume()
  return shared
}

/** Test hook: forget the shared context. */
export function resetAudioContextForTests(): void {
  shared = null
}

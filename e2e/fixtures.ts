import { test as base, type Page, type TestInfo } from '@playwright/test'

type FakeMicOptions = { hz?: number; amp?: number; deny?: string | null }

declare global {
  interface Window {
    /** 由 wakeLock.spec.ts 注入，記錄 wake lock 的取得與釋放。 */
    __wakeLock?: string[]
    __fakeMic: {
      hz: number
      amp: number
      deny: string | null
      constraints?: MediaStreamConstraints
      calls: number
      setHz(hz: number): void
      setAmp(amp: number): void
    }
  }
}

/** Replaces getUserMedia with an oscillator-backed stream so tests control the "played" pitch. */
async function installFakeMic(page: Page, options: FakeMicOptions = {}) {
  await page.addInitScript((opts) => {
    let osc: OscillatorNode | null = null
    let gain: GainNode | null = null
    window.__fakeMic = {
      hz: opts.hz ?? 440,
      amp: opts.amp ?? 0.4,
      deny: opts.deny ?? null,
      calls: 0,
      setHz(hz) {
        this.hz = hz
        osc?.frequency.setValueAtTime(hz, osc.context.currentTime)
      },
      setAmp(amp) {
        this.amp = amp
        gain?.gain.setValueAtTime(amp, gain.context.currentTime)
      },
    }
    const devices = navigator.mediaDevices
    devices.getUserMedia = async (constraints) => {
      const fake = window.__fakeMic
      fake.calls++
      fake.constraints = constraints
      if (fake.deny) throw new DOMException('fake', fake.deny)
      const ctx = new AudioContext()
      await ctx.resume()
      osc = ctx.createOscillator()
      gain = ctx.createGain()
      osc.frequency.value = fake.hz
      gain.gain.value = fake.amp
      const dest = ctx.createMediaStreamDestination()
      osc.connect(gain).connect(dest)
      osc.start()
      return dest.stream
    }
  }, options)
}

export async function shot(page: Page, testInfo: TestInfo, name: string) {
  const safe = `${testInfo.project.name}-${name}`.replace(/[^\p{L}\p{N}._-]+/gu, '_')
  const path = testInfo.outputPath(`${safe}.png`)
  await page.screenshot({ path, fullPage: true })
  await testInfo.attach(name, { path, contentType: 'image/png' })
}

export const test = base.extend<{ fakeMic: (options?: FakeMicOptions) => Promise<void> }>({
  fakeMic: async ({ page }, use) => {
    await use((options) => installFakeMic(page, options))
  },
})

export { expect } from '@playwright/test'

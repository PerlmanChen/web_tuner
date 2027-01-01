## Context

Greenfield repo, no existing code or specs. Client-only app, static hosting on GitHub Pages (HTTPS, sub-path, no rewrites). See proposal.md for motivation and the approved Vite-ecosystem supply-chain exception. Assumes Node 22+, pnpm, TypeScript strict.

## Goals / Non-Goals

**Goals:**
- Keep audio/DSP logic pure and testable without a microphone, so unit tests carry coverage.
- Minimal dependencies (supply-chain rule, small-team maintenance).
- Work on iOS Safari, Android Chrome, desktop Chrome/Firefox/Safari.

**Non-Goals:**
- Polyphonic detection, chord tuning, strobe tuner.
- Accounts, sync, sharing tunings by URL.
- Bass and mandolin presets, string-count editing for custom tunings.
- Server-side anything.

## Decisions

**Layering.** Three layers so DSP and state are testable without a browser audio stack:
```
src/dsp/      pure functions: pitch detector, hzToNote, centsBetween, smoothing, nearestString
src/audio/    Web Audio adapters: mic capture, analyser loop, tone generator
src/ui/       React components + hooks; state in React (useReducer/context)
src/data/     instruments, tunings, storage (versioned), i18n catalogs
```

**Pitch algorithm: self-implemented McLeod Pitch Method (MPM)** over a 2048-sample Float32 frame.
- Alternatives: YIN (similar accuracy, needs a threshold tuned per signal), plain autocorrelation (octave errors on violin-family harmonics), FFT peak (too coarse), npm `pitchy` (MPM, but adds a dependency needing a provenance check).
- Rationale: about 100 lines, zero dependencies, deterministic tests with synthetic signals. Lowest target is Cello C2 (65.4 Hz, period about 674 samples at 44.1 kHz), so 2048 samples cover about 3 periods. Custom tunings below C2 enlarge the frame to 4096 dynamically.
- Fallback if MPM fails the weak-fundamental test case: switch to YIN behind the same `detect(frame, sampleRate, range)` interface.

**Capture loop: `AnalyserNode.getFloatTimeDomainData` polled in `requestAnimationFrame`.**
- Alternative: AudioWorklet (off main thread, steadier). Deferred because it adds worklet bundling and GitHub Pages path handling; the detector interface is frame-based, so moving to a worklet later does not change DSP or UI.
- getUserMedia constraints set `echoCancellation`, `noiseSuppression`, `autoGainControl` to false.
- AudioContext is created and resumed inside the Start click handler.

**Smoothing.** Median of the last 5 frequency estimates, then EMA on cents. Silence threshold by RMS; MPM clarity below 0.9 is treated as no pitch. Values are starting points to be tuned on real instruments.

**Nearest string and hysteresis.** Distance is `|1200*log2(f/fString)|`. A new target replaces the current one only after it has been nearest for 3 consecutive frames and the current target is at least 15 cents farther. Constants are named and unit-tested.

**In-tune.** Constants `IN_TUNE_CENTS = 5`, `IN_TUNE_HOLD_MS = 500`, in one module. Time comes from the frame timestamp, not `Date.now`, for deterministic tests.

**Tuning data model.**
```ts
type Tuning = { id: string; nameKey?: string; name?: string; strings: number[] /* MIDI note numbers, playing order */; builtIn: boolean }
type Instrument = { id: string; nameKey: string; tunings: Tuning[] }
```
String labels are derived from MIDI numbers. Frequencies: `f = refA4 * 2^((midi-69)/12)`.

**Persistence.** One localStorage key `tuner:v1` holding `{ version, customTunings, selection, refA4, lang }`. Parse with manual validation; invalid data falls back to defaults and is not overwritten until the user saves. An in-memory store is used when localStorage throws.

**Reference tone.** OscillatorNode (sine) into a GainNode with 20 ms linear ramps. Detection is suspended while playing, to avoid feedback from the speaker. A shared AudioContext is reused.

**i18n: self-written, about 40 lines** (catalog objects, `t(key, params)`, React context, English fallback, key-parity test).
- Alternative: react-i18next / i18next. Rejected for MVP: two languages and few strings do not justify a dependency, and it avoids a new provenance check. Revisit if languages grow. Note names are not in catalogs.

**PWA: `vite-plugin-pwa`** (approved exception) with `registerType: 'prompt'`, so updates are applied only on user accept. `base`, manifest `scope` and `start_url` come from one `BASE_PATH` value set by CI (`/<repo>/`). Alternative: hand-written service worker; rejected since precache manifest generation is the plugin's strength.

**Deployment.** GitHub Actions: `pnpm install --frozen-lockfile`, lint, typecheck, test with coverage, SBOM check, build, `actions/upload-pages-artifact`, `actions/deploy-pages`. SBOM by `syft`/`cdxgen`; the check script reads a blocklist file in the repo and an explicit allowlist for `vite`, `vite-plugin-pwa`, `vitest`. No client router, so no 404 fallback needed.

**UI.** SVG needle gauge scaled by viewBox; CSS grid layout that reflows between phone and tablet/desktop. Direction is shown by text and arrow in addition to color. Wake Lock API used when present.

**Testing.** Vitest with synthetic signals (sine, sawtooth, weak-fundamental harmonic mix, noise) for DSP; React Testing Library for UI; Web Audio is mocked in adapters. Each spec Scenario maps to at least one test. Coverage target per repo rule: overall at least 80%, diff at least 85%.

## Risks / Trade-offs

- [MPM misreads weak-fundamental bowed tones] → weak-fundamental test case; YIN fallback behind same interface; restrict range per tuning.
- [iOS standalone PWA microphone quirks] → real-device test task before release; document known issues.
- [rAF polling on main thread can stutter under load] → light per-frame work; AudioWorklet upgrade path kept open.
- [Service worker scope mistakes on GitHub Pages] → single `BASE_PATH` source, CI check that the built manifest matches, test on a real project Pages URL.
- [Users stuck on old version] → prompt-style update notice; notice visible across sessions.
- [Hysteresis and smoothing constants are guesses] → centralised constants, tune with real instruments before release.
- [Vite-ecosystem exception] → recorded in proposal; CI allowlist lists only the three approved packages, so any new package is still checked.
- [Repo has no commits] → create a baseline commit on `master` before merge steps.

## Migration Plan

New project, nothing to migrate. Deploy by enabling Pages with "GitHub Actions" source. Rollback: redeploy the previous commit; users get the older build via the update prompt. Storage key is versioned for later migrations.

## Open Questions

- Exact icon and visual design (can be decided during UI tasks).
- Repository name, which sets the Pages sub-path; supplied via CI variable.

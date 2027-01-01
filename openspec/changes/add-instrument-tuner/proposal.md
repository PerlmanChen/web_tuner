## Why

Musicians need a free tuner that runs in any browser on desktop, tablet and phone, works offline, and supports common instruments and alternate tunings. No such project exists in this repo yet (greenfield).

## What Changes

- New client-rendered React + TypeScript single-page app (no backend, no SSR), built with Vite, installable as a PWA.
- Microphone pitch detection (YIN or MPM, self-implemented) showing note name and cents offset.
- Built-in instruments: Violin, Viola, Cello, Guitar, Ukulele, each with a standard tuning. Guitar adds Drop D, DADGAD, Open G, Half-step down. Ukulele adds Baritone.
- Chromatic mode plus instrument mode with automatic nearest-string detection and manual string selection.
- User-defined custom tunings (per-string pitch), persisted in localStorage.
- Tuning-fork style reference tone: any note, independent of the selected instrument, adjustable reference pitch (A4 415-466 Hz).
- "In tune" feedback at within ±5 cents held for 500 ms.
- i18n: English (default) and Traditional Chinese.
- Deployment to GitHub Pages via GitHub Actions.

## Capabilities

### New Capabilities
- `pitch-detection`: Microphone capture, pitch detection, frequency to note/cents conversion, smoothing.
- `instrument-tunings`: Built-in instruments and tunings, custom tunings, persistence.
- `tuner-ui`: Tuner display, chromatic/instrument modes, string selection, in-tune feedback, responsive layout.
- `reference-tone`: Tuning-fork style tone generator and adjustable reference pitch.
- `pwa`: Web app manifest, service worker, offline use, update prompt.
- `i18n`: English and Traditional Chinese localization, language detection and switching.
- `deployment`: GitHub Pages build and deploy pipeline with correct base path.

### Modified Capabilities
<!-- None: no existing specs -->

## Impact

- New code: whole app under `src/`, Vite/TypeScript/Vitest configuration, `public/` PWA assets, `.github/workflows/`.
- Dependencies: react, react-dom, vite, vite-plugin-pwa, vitest, i18n approach decided in design.
- **Supply-chain exception (approved by user):** the Vite ecosystem (vite, vite-plugin-pwa, vitest) is accepted although maintainer origin could not be confirmed. Any other dependency must still pass the China-origin check, and each dependency change must report "SBOM China-origin check: PASS / FAIL".
- Runtime constraints: requires HTTPS and a user gesture to start the microphone (iOS Safari). Real-device testing on iOS standalone PWA is a known delivery risk.
- Repo note: the repo currently has no commits; a baseline commit on `master` is needed before the branch can be rebased or merged.

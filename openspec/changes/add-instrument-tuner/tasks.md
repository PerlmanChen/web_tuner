## 1. Project setup

- [ ] 1.1 Scaffold Vite + React + TypeScript (strict) with pnpm; add eslint, Vitest, React Testing Library, coverage
- [ ] 1.2 Add `.gitignore`, `BASE_PATH`-driven Vite `base`, and `pnpm lint` / `typecheck` / `test` scripts
- [ ] 1.3 Generate SBOM, run China-origin check, record result (SBOM China-origin check: PASS / FAIL)

## 2. DSP core (`src/dsp`)

- [ ] 2.1 Implement `hzToNote` / `noteToHz` with reference pitch and cents calculation, with tests
- [ ] 2.2 Implement MPM pitch detector with range limits, silence and clarity thresholds, with synthetic-signal tests (sine, sawtooth, weak fundamental, noise, C2)
- [ ] 2.3 Implement smoothing (median + EMA) with tests
- [ ] 2.4 Implement nearest-string selection with hysteresis, with tests
- [ ] 2.5 Implement in-tune tracker (±5 cents, 500 ms) driven by frame timestamps, with tests

## 3. Data and storage (`src/data`)

- [ ] 3.1 Define instruments and built-in tunings (Violin, Viola, Cello, Guitar, Ukulele) with tests on derived labels and frequencies
- [ ] 3.2 Implement versioned localStorage store with validation, corrupt-data fallback and in-memory fallback, with tests
- [ ] 3.3 Implement custom tuning create / rename / delete / copy-from-built-in logic and pitch range validation, with tests

## 4. Audio adapters (`src/audio`)

- [ ] 4.1 Implement mic capture (gesture-started AudioContext, constraints off, permission and device errors) and analyser frame loop
- [ ] 4.2 Implement detection range derived from the current tuning
- [ ] 4.3 Implement reference tone generator with gain ramps and detection suspension

## 5. i18n (`src/data/i18n`)

- [ ] 5.1 Implement `t()`, provider, English fallback, language detection (zh-TW/HK/Hant to zh-Hant), persistence and `<html lang>` sync
- [ ] 5.2 Add `en` and `zh-Hant` catalogs and a key-parity test

## 6. UI

- [ ] 6.1 App shell, Start/Stop flow, permission and error states
- [ ] 6.2 Gauge, note readout, Hz readout, direction cues, in-tune state and live text region
- [ ] 6.3 Mode switch (Chromatic / Instrument), instrument and tuning selectors, string list with auto/manual target
- [ ] 6.4 Custom tuning editor UI
- [ ] 6.5 Reference tone panel and reference pitch setting
- [ ] 6.6 Language switch
- [ ] 6.7 Responsive layout (phone, tablet, desktop; portrait and landscape), touch targets, keyboard support
- [ ] 6.8 Wake lock while listening, with unsupported fallback

## 7. PWA

- [ ] 7.1 Configure `vite-plugin-pwa` (prompt update), manifest, icons (192, 512, maskable)
- [ ] 7.2 Implement update-available notice
- [ ] 7.3 Verify offline reload and installability on a built preview

## 8. Deployment

- [ ] 8.1 Add GitHub Actions workflow: install, lint, typecheck, test with coverage, SBOM check, build, deploy to Pages
- [ ] 8.2 Add SBOM check script with blocklist and Vite-ecosystem allowlist, with tests
- [ ] 8.3 Verify sub-path build (assets, manifest scope, service worker) against a Pages-like base

## 9. Verification

- [ ] 9.1 Map every spec Scenario to a test and write `test-reports/YYYY-MM-DD_HHMM_add-instrument-tuner.md`
- [ ] 9.2 Manual test on real devices: iOS Safari, iOS installed PWA, Android Chrome, desktop Chrome and Firefox, with real instruments for smoothing and hysteresis constants
- [ ] 9.3 Run `openspec validate add-instrument-tuner` and full lint / typecheck / test, confirm coverage (overall at least 80%, diff at least 85%)

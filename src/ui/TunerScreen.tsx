import { useCallback, useMemo, useState } from 'react'
import type { MicErrorKind } from '../audio/mic'
import { findTuning } from '../data/customTunings'
import type { MessageKey } from '../data/i18n/catalogs'
import { useI18n } from '../data/i18n/context'
import { findInstrument, standardTuning } from '../data/instruments'
import type { PipelineConfig } from '../dsp/pipeline'
import type { UpdateApi } from '../pwa/updates'
import { useServiceWorkerUpdate } from '../pwa/updates'
import { LanguageSwitch } from './LanguageSwitch'
import { type Mode, ModeSwitch } from './ModeSwitch'
import { Readout } from './Readout'
import { ReferenceTonePanel } from './ReferenceTonePanel'
import { RefPitchControl } from './RefPitchControl'
import { StringList } from './StringList'
import { TuningManager } from './TuningManager'
import { TuningPicker } from './TuningPicker'
import type { SettingsApi } from './useSettings'
import { UpdateNotice } from './UpdateNotice'
import { type ToneDeps, useTone } from './useTone'
import { type TunerDeps, useTuner } from './useTuner'
import { useWakeLock } from './useWakeLock'

const ERROR_KEYS: Record<MicErrorKind, MessageKey> = {
  permissionDenied: 'error.permissionDenied',
  noDevice: 'error.noDevice',
  unsupported: 'error.unsupported',
  unknown: 'error.unknown',
}

type Props = {
  settingsApi: SettingsApi
  tunerDeps?: TunerDeps
  toneDeps?: ToneDeps
  updateApi?: UpdateApi
}

export function TunerScreen({ settingsApi, tunerDeps, toneDeps, updateApi }: Props) {
  const { t } = useI18n()
  const { settings, storageStatus, update } = settingsApi
  // Chromatic 為預設：任何樂器都能用，不會預設以吉他弦為基準。
  const [mode, setMode] = useState<Mode>('chromatic')
  const [manualString, setManualString] = useState<number | null>(null)

  const { instrumentId, tuningId } = settings.selection
  const selectedTuning = findTuning(settings, instrumentId, tuningId) ?? null

  const config = useMemo<PipelineConfig>(
    () => ({
      refA4: settings.refA4,
      tuning: mode === 'instrument' ? selectedTuning : null,
      manualString: mode === 'instrument' ? manualString : null,
    }),
    [settings.refA4, mode, selectedTuning, manualString],
  )
  const tuner = useTuner(config, tunerDeps)
  const tone = useTone({ onStart: tuner.pauseDetection, onEnd: tuner.resumeDetection }, toneDeps)
  const updateState = useServiceWorkerUpdate(updateApi)
  const listening = tuner.status === 'listening'
  useWakeLock(listening)
  const starting = tuner.status === 'starting'

  const selectInstrument = useCallback(
    (nextId: string) => {
      const instrument = findInstrument(nextId)
      if (!instrument) return
      setManualString(null)
      update((current) => ({
        ...current,
        selection: { instrumentId: nextId, tuningId: standardTuning(instrument).id },
      }))
    },
    [update],
  )

  const selectTuning = useCallback(
    (nextId: string) => {
      setManualString(null)
      update((current) => ({ ...current, selection: { ...current.selection, tuningId: nextId } }))
    },
    [update],
  )

  return (
    <div className="app">
      <header className="app-header">
        <h1>{t('app.title')}</h1>
        <LanguageSwitch />
      </header>

      <main className="app-main">
        <UpdateNotice state={updateState} />
        {storageStatus === 'corrupt' && <p className="notice">{t('storage.corrupt')}</p>}
        {storageStatus === 'unavailable' && <p className="notice">{t('storage.unavailable')}</p>}

        <section className="tuner" aria-labelledby="tuner-status">
          <Readout reading={tuner.reading} />

          <p id="tuner-status" className="status">
            {starting && t('status.starting')}
            {listening && (tuner.reading ? t('status.listening') : t('status.noPitch'))}
            {(tuner.status === 'idle' || tuner.status === 'error') && t('status.idle')}
          </p>

          {tuner.error && (
            <div role="alert" className="error">
              <p>{t(ERROR_KEYS[tuner.error])}</p>
              <button type="button" onClick={() => void tuner.start()}>
                {t('action.retry')}
              </button>
            </div>
          )}

          <button
            type="button"
            className="start-stop"
            aria-pressed={listening}
            disabled={starting}
            onClick={() => (listening ? tuner.stop() : void tuner.start())}
          >
            {listening ? t('control.stop') : t('control.start')}
          </button>
        </section>

        <section className="controls">
          <ModeSwitch mode={mode} onChange={setMode} />

          {mode === 'instrument' && (
            <>
              <TuningPicker
                settings={settings}
                onInstrumentChange={selectInstrument}
                onTuningChange={selectTuning}
              />
              {selectedTuning && (
                <TuningManager
                  settings={settings}
                  tuning={selectedTuning}
                  onSettingsChange={(next) => {
                    setManualString(null)
                    update(() => next)
                  }}
                />
              )}
              {selectedTuning && (
                <StringList
                  tuning={selectedTuning}
                  manualString={manualString}
                  targetIndex={tuner.reading?.targetIndex ?? null}
                  onSelect={setManualString}
                />
              )}
            </>
          )}
        </section>

        <section className="settings">
          <ReferenceTonePanel tone={tone} refA4={settings.refA4} />
          <RefPitchControl
            refA4={settings.refA4}
            onChange={(refA4) => update((current) => ({ ...current, refA4 }))}
          />
        </section>
      </main>
    </div>
  )
}

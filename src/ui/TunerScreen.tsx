import { useMemo } from 'react'
import { useI18n } from '../data/i18n/context'
import type { MessageKey } from '../data/i18n/catalogs'
import type { MicErrorKind } from '../audio/mic'
import type { PipelineConfig } from '../dsp/pipeline'
import type { SettingsApi } from './useSettings'
import { type TunerDeps, useTuner } from './useTuner'

const ERROR_KEYS: Record<MicErrorKind, MessageKey> = {
  permissionDenied: 'error.permissionDenied',
  noDevice: 'error.noDevice',
  unsupported: 'error.unsupported',
  unknown: 'error.unknown',
}

type Props = {
  settingsApi: SettingsApi
  tunerDeps?: TunerDeps
}

export function TunerScreen({ settingsApi, tunerDeps }: Props) {
  const { t } = useI18n()
  const { settings, storageStatus } = settingsApi

  const config = useMemo<PipelineConfig>(
    () => ({ refA4: settings.refA4, tuning: null, manualString: null }),
    [settings.refA4],
  )
  const tuner = useTuner(config, tunerDeps)
  const listening = tuner.status === 'listening'
  const starting = tuner.status === 'starting'

  return (
    <div className="app">
      <header className="app-header">
        <h1>{t('app.title')}</h1>
      </header>

      <main className="app-main">
        {storageStatus === 'corrupt' && <p className="notice">{t('storage.corrupt')}</p>}
        {storageStatus === 'unavailable' && <p className="notice">{t('storage.unavailable')}</p>}

        <section className="tuner" aria-labelledby="tuner-status">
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

          {tuner.reading && <output className="note">{tuner.reading.noteName}</output>}
        </section>
      </main>
    </div>
  )
}

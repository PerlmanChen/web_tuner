import { useCallback, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { MicErrorKind } from '../audio/mic'
import type { MessageKey } from '../data/i18n/catalogs'
import { useI18n } from '../data/i18n/context'
import { DEFAULT_INSTRUMENT_ID, findInstrument } from '../data/instruments'
import type { PipelineConfig } from '../dsp/pipeline'
import type { UpdateApi } from '../pwa/updates'
import { useServiceWorkerUpdate } from '../pwa/updates'
import { LanguageSwitch } from './LanguageSwitch'
import { errorClass, noticeClass } from './notice'
import { Readout } from './Readout'
import { RefPitchControl } from './RefPitchControl'
import { StringList } from './StringList'
import { InstrumentPicker } from './InstrumentPicker'
import type { SettingsApi } from './useSettings'
import { UpdateNotice } from './UpdateNotice'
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
  updateApi?: UpdateApi
}

export function TunerScreen({ settingsApi, tunerDeps, updateApi }: Props) {
  const { t } = useI18n()
  const { settings, storageStatus, update } = settingsApi
  const [manualString, setManualString] = useState<number | null>(null)

  const instrument = findInstrument(settings.instrumentId) ?? findInstrument(DEFAULT_INSTRUMENT_ID)!
  const tuning = instrument.tuning

  const config = useMemo<PipelineConfig>(
    () => ({ refA4: settings.refA4, tuning, manualString }),
    [settings.refA4, tuning, manualString],
  )
  const tuner = useTuner(config, tunerDeps)
  const updateState = useServiceWorkerUpdate(updateApi)
  const listening = tuner.status === 'listening'
  useWakeLock(listening)
  const starting = tuner.status === 'starting'

  const selectInstrument = useCallback(
    (nextId: string) => {
      if (!findInstrument(nextId)) return
      setManualString(null)
      update((current) => ({ ...current, instrumentId: nextId }))
    },
    [update],
  )

  return (
    <div className="mx-auto grid min-h-dvh max-w-[900px] grid-rows-[auto_1fr] gap-2 p-3 short:gap-1 short:p-[0.4rem]">
      <header className="flex items-center justify-between gap-3">
        <h1 className="m-0 text-[1.1rem] font-semibold text-muted-foreground">{t('app.title')}</h1>
        <LanguageSwitch />
      </header>

      <main className="grid content-start gap-4 short:gap-2 wide:grid-cols-[minmax(300px,1fr)_minmax(320px,1.1fr)] wide:items-start wide:gap-x-5">
        <div className="wide:col-span-full empty:hidden">
          <UpdateNotice state={updateState} />
        </div>
        {storageStatus === 'corrupt' && <p className={`${noticeClass} wide:col-span-full`}>{t('storage.corrupt')}</p>}
        {storageStatus === 'unavailable' && (
          <p className={`${noticeClass} wide:col-span-full`}>{t('storage.unavailable')}</p>
        )}

        <section
          className="grid justify-items-center gap-2 wide:sticky wide:top-2 wide:col-start-1 wide:row-span-2"
          aria-labelledby="tuner-status"
        >
          <Readout reading={tuner.reading} />

          <p id="tuner-status" className="my-1 min-h-[1.4em] text-muted-foreground">
            {starting && t('status.starting')}
            {listening && (tuner.reading ? t('status.listening') : t('status.noPitch'))}
            {(tuner.status === 'idle' || tuner.status === 'error') && t('status.idle')}
          </p>

          {tuner.error && (
            <div role="alert" className={errorClass}>
              <p className="m-0">{t(ERROR_KEYS[tuner.error])}</p>
              <Button variant="secondary" className="mt-2" onClick={() => void tuner.start()}>
                {t('action.retry')}
              </Button>
            </div>
          )}

          <Button
            variant={listening ? 'secondary' : 'default'}
            className="min-w-36 rounded-full px-6 font-bold"
            aria-pressed={listening}
            disabled={starting}
            onClick={() => (listening ? tuner.stop() : void tuner.start())}
          >
            {listening ? t('control.stop') : t('control.start')}
          </Button>
        </section>

        <section className="grid gap-3 wide:col-start-2">
          <InstrumentPicker instrumentId={instrument.id} onChange={selectInstrument} />
          <StringList
            tuning={tuning}
            manualString={manualString}
            targetIndex={tuner.reading?.targetIndex ?? null}
            onSelect={setManualString}
          />
        </section>

        <section className="grid gap-3 border-t border-border pt-3 wide:col-start-2">
          <RefPitchControl
            refA4={settings.refA4}
            onChange={(refA4) => update((current) => ({ ...current, refA4 }))}
          />
        </section>
      </main>
    </div>
  )
}

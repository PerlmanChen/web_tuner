import { useCallback, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { MicErrorKind } from '../../audio/mic'
import type { MessageKey } from '../../data/i18n/catalogs'
import { useI18n } from '../../data/i18n/context'
import { DEFAULT_INSTRUMENT_ID, findInstrument } from '../../data/instruments'
import type { PipelineConfig } from '../../dsp/pipeline'
import { useNavigation } from '../nav/navigation'
import { errorClass } from '../notice'
import { Readout } from '../Readout'
import { StringList } from '../StringList'
import type { Settings } from '../../data/storage'
import { type TunerDeps, useTuner } from '../useTuner'
import { useWakeLock } from '../useWakeLock'
import { InstrumentSummary } from './InstrumentSummary'
import { PageHeader } from './PageHeader'

const ERROR_KEYS: Record<MicErrorKind, MessageKey> = {
  permissionDenied: 'error.permissionDenied',
  noDevice: 'error.noDevice',
  unsupported: 'error.unsupported',
  unknown: 'error.unknown',
}

type Props = { settings: Settings; tunerDeps?: TunerDeps }

/**
 * 調音頁面：讀數、樂器摘要、弦清單與開始鍵。離開頁面時元件卸載，
 * useTuner 與 useWakeLock 的 cleanup 會停止擷取並釋放 wake lock。
 */
export function TunerPage({ settings, tunerDeps }: Props) {
  const { t } = useI18n()
  const { navigate } = useNavigation()
  const [manualString, setManualString] = useState<number | null>(null)

  const instrument = findInstrument(settings.instrumentId) ?? findInstrument(DEFAULT_INSTRUMENT_ID)!
  const tuning = instrument.tuning

  const config = useMemo<PipelineConfig>(
    () => ({ refA4: settings.refA4, tuning, manualString }),
    [settings.refA4, tuning, manualString],
  )
  const tuner = useTuner(config, tunerDeps)
  const listening = tuner.status === 'listening'
  useWakeLock(listening)
  const starting = tuner.status === 'starting'
  const openSettings = useCallback(() => navigate('settings'), [navigate])

  return (
    <>
      <PageHeader title={t('app.title')} />

      <div className="grid content-start gap-4 short:gap-2 wide:grid-cols-[minmax(300px,1fr)_minmax(320px,1.1fr)] wide:items-start wide:gap-x-5">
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
          <InstrumentSummary instrument={instrument} onOpenSettings={openSettings} />
          <StringList
            tuning={tuning}
            manualString={manualString}
            targetIndex={tuner.reading?.targetIndex ?? null}
            onSelect={setManualString}
          />
        </section>
      </div>
    </>
  )
}

import type { MessageKey } from '../../data/i18n/catalogs'
import { useI18n } from '../../data/i18n/context'
import { PageHeader } from './PageHeader'

/** 節拍器、音階、和弦的佔位頁面：只有標題與「即將推出」說明。 */
export function ComingSoonPage({ titleKey }: { titleKey: MessageKey }) {
  const { t } = useI18n()
  return (
    <>
      <PageHeader title={t(titleKey)} />
      <p className="m-0 rounded-lg bg-card px-4 py-6 text-center text-lg text-muted-foreground" data-testid="coming-soon">
        {t('comingSoon.text')}
      </p>
    </>
  )
}

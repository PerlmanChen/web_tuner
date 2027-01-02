import { Menu } from 'lucide-react'
import { type ReactNode, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { useI18n } from '../../data/i18n/context'
import { PAGE_TITLE_ID } from '../nav/routes'
import { useNavigation } from '../nav/navigation'

/** 每個頁面左上角的 ☰（桌機版改用 side menu，不顯示）與頁面標題。標題可被程式聚焦，換頁後焦點移到這裡。 */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  const { t } = useI18n()
  const { wide, menuOpen, openMenu } = useNavigation()
  const buttonRef = useRef<HTMLButtonElement>(null)
  return (
    <header className="flex min-h-tap items-center gap-2">
      {!wide && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('nav.open')}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          ref={buttonRef}
          onClick={() => openMenu(buttonRef.current)}
        >
          <Menu aria-hidden="true" />
        </Button>
      )}
      <h1
        id={PAGE_TITLE_ID}
        tabIndex={-1}
        className="m-0 flex-1 text-[1.1rem] font-semibold text-muted-foreground outline-none"
      >
        {title}
      </h1>
      {children}
    </header>
  )
}

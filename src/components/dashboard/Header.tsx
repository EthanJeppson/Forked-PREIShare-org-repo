import { MOBILE_NAV_ID } from './MobileNav'

export type HeaderProps = {
  /** Title of the current dashboard page, shown next to the brand. */
  pageTitle: string
  /** Called when the small-screen menu button is pressed (it opens or closes the menu). The button is hidden when this is not passed. */
  onMenuClick?: () => void
  /** Whether the small-screen menu is open. Reported to assistive tech on the menu button. */
  menuOpen?: boolean
}

/**
 * Top chrome for the PREIshare investor dashboard: brand, page title,
 * and a "Demo data" badge. It holds no session or auth state (SessionBar
 * shows the signed-in user) and renders no navigation links.
 */
export function Header({ pageTitle, onMenuClick, menuOpen = false }: HeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--surface-strong)] px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        {onMenuClick ? (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls={MOBILE_NAV_ID}
            aria-haspopup="dialog"
            className="inline-flex h-11 min-w-11 shrink-0 px-3 text-sm font-semibold items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--chip-bg)] text-[var(--sea-ink)] md:hidden"
          >
            <span aria-hidden="true">Menu</span>
          </button>
        ) : null}
        <div className="min-w-0">
          <p className="island-kicker m-0">PREIshare</p>
          <h1 className="m-0 truncate text-lg font-semibold text-[var(--sea-ink)]">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span className="rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--sea-ink-soft)]">
          Demo data
        </span>
      </div>
    </header>
  )
}

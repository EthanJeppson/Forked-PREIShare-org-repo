import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { createClientOnlyFn } from '@tanstack/react-start'
import { signOut } from '../../lib/auth/session'
import type { SessionUser } from '../../lib/auth/session'
import { createBrowserSupabaseClient } from '../../lib/supabase.client'

// Start's import protection denies *.client.* files in the server build, and
// this component is also bundled for SSR. createClientOnlyFn strips the call
// from the server bundle; sign-out only ever runs in the browser.
const revokeBrowserSession = createClientOnlyFn(() =>
  createBrowserSupabaseClient().auth.signOut({ scope: 'local' }),
)

export type SessionBarProps = {
  /** The signed-in user from the route guard's context. */
  user: SessionUser
}

/**
 * "Signed in as" line and Sign out button, shown at the top of every page
 * inside AppShell (the dashboard pages, /search and /saved).
 */
export function SessionBar({ user }: SessionBarProps) {
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await revokeBrowserSession()
    } catch {
      // A failed revoke must not stop the cookie from being cleared below.
    }
    try {
      await signOut()
      await navigate({ to: '/login' })
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="m-0 min-w-0 break-words text-sm text-[var(--sea-ink-soft)]">
        Signed in as{' '}
        <strong className="text-[var(--sea-ink)]">
          {user.email ?? user.id}
        </strong>
      </p>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={signingOut}
        className="inline-flex h-11 items-center rounded-lg border border-[var(--line)] bg-[var(--chip-bg)] px-4 text-sm font-semibold text-[var(--sea-ink)] disabled:opacity-60"
      >
        {signingOut ? 'Signing out...' : 'Sign out'}
      </button>
    </div>
  )
}

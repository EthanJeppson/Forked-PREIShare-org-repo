import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { MoreLikeThis } from '../components/saved/MoreLikeThis'
import { getUser } from '../lib/auth/session'
import { listSavedProperties } from '../server/saved-properties'
import type { ListSavedResult } from '../server/saved-properties'

// The signed-in investor's private shortlist.
//
// beforeLoad sends signed-out visitors to /login (same guard as /dashboard and
// /search) before the loader runs. The loader calls listSavedProperties, which
// reads the owner from the session on the server; this route takes no user id
// from the URL and runs no query of its own, so Row Level Security still decides
// which rows come back.
export const Route = createFileRoute('/saved')({
  beforeLoad: async () => {
    const user = await getUser()
    if (!user) throw redirect({ to: '/login' })
    return { user }
  },
  loader: (): Promise<ListSavedResult> => listSavedProperties(),
  // No cached copy: a save or remove elsewhere must not show an old list here.
  gcTime: 0,
  errorComponent: SavedLoadError,
  component: SavedPage,
})

const SNIPPET_LENGTH = 160

const actionLinkClass =
  'inline-flex h-11 items-center rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-5 text-sm font-semibold text-[var(--lagoon-deep)] no-underline'
const alertClass =
  'm-0 rounded-lg border border-[var(--line)] bg-[var(--chip-bg)] px-3 py-2 text-sm font-semibold text-[var(--sea-ink)]'

function SavedHeader() {
  return (
    <section className="island-shell grid gap-3 rounded-2xl p-6 sm:p-8">
      <p className="island-kicker m-0">Your shortlist</p>
      <h1 className="display-title m-0 text-3xl font-bold text-[var(--sea-ink)] sm:text-4xl">
        Saved properties
      </h1>
      <p className="m-0 max-w-3xl text-base leading-7 text-[var(--sea-ink-soft)]">
        Only you can see this list.
      </p>
    </section>
  )
}

function SavedPage() {
  const result = Route.useLoaderData()

  if (!result.ok) {
    return (
      <main className="page-wrap grid gap-6 px-4 py-12">
        <SavedHeader />
        <p role="alert" className={alertClass}>
          {result.code === 'unauthenticated'
            ? 'Sign in to see your saved properties.'
            : 'We could not load your shortlist. Please try again.'}
        </p>
        {result.code === 'unauthenticated' ? (
          <Link to="/login" className={`${actionLinkClass} justify-self-start`}>
            Sign in
          </Link>
        ) : null}
      </main>
    )
  }

  const { items } = result

  return (
    <main className="page-wrap grid gap-6 px-4 py-12">
      <SavedHeader />

      {items.length === 0 ? (
        <section className="island-shell grid gap-3 rounded-2xl p-4 sm:p-5">
          <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
            You have not saved any properties yet. Search for a listing and choose Save.
          </p>
          <Link to="/search" className={`${actionLinkClass} justify-self-start`}>
            Search properties
          </Link>
        </section>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {items.map((item) => (
            <li key={item.id} className="island-shell grid gap-3 rounded-2xl p-4 sm:p-5">
              <div className="grid gap-1">
                <h2 className="m-0 text-lg font-semibold text-[var(--sea-ink)]">
                  {item.listing.title}
                </h2>
                {item.listing.city ? (
                  <p className="m-0 text-sm text-[var(--sea-ink-soft)]">{item.listing.city}</p>
                ) : null}
                <p className="m-0 text-base leading-7 text-[var(--sea-ink)]">
                  {item.listing.description.length > SNIPPET_LENGTH
                    ? `${item.listing.description.slice(0, SNIPPET_LENGTH).trimEnd()}…`
                    : item.listing.description}
                </p>
              </div>
              <MoreLikeThis saved={item} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

/** Thrown loader errors (for example the server is unreachable). Never shows the error itself. */
function SavedLoadError() {
  return (
    <main className="page-wrap grid gap-6 px-4 py-12">
      <SavedHeader />
      <p role="alert" className={alertClass}>
        We could not load your shortlist. Please try again.
      </p>
    </main>
  )
}

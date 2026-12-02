import { useEffect, useState } from 'react'
import { createServerFn, useServerFn } from '@tanstack/react-start'
import { getSession } from '../../lib/auth/session'
import { formatCurrency } from '../../lib/format'
import { searchPropertiesByText } from '../../lib/property-search'
import type { PropertyMatch } from '../../lib/property-search'
import { createServerSupabaseClient } from '../../lib/supabase.server'
import type { SavedProperty } from '../../types/saved-property'
import { SavePropertyButton } from '../listings/SavePropertyButton'

// More like this: listings similar to one saved property.
//
// Similarity comes ONLY from the existing Sprint 5 helper, searchPropertiesByText
// (src/lib/property-search.ts), which embeds text with gte-small and calls the
// existing match_properties function over the sample_listings catalog. Nothing
// here writes SQL, names another database function, or reads saved_properties:
// other investors' shortlists are never used to find neighbours.

const MAX_SIMILAR = 3
/** Same cap as POST /api/properties/search, so one card can't do outsized embedding work. */
const MAX_TEXT_LENGTH = 500

type SimilarResult =
  | { ok: true; matches: Array<PropertyMatch> }
  | { ok: false; signIn: boolean }

/**
 * Thin server forwarder, called the way /search reaches the helper: it checks
 * the session, then passes the listing text to searchPropertiesByText with the
 * signed-in user's client (so RLS applies). No ranking or filtering of its own.
 */
const findSimilarListings = createServerFn({ method: 'POST' })
  .validator((input: { text: string }) => input)
  .handler(async ({ data }): Promise<SimilarResult> => {
    const text =
      typeof data.text === 'string' ? data.text.trim().slice(0, MAX_TEXT_LENGTH) : ''
    if (text === '') return { ok: false, signIn: false }

    try {
      const session = await getSession()
      if (!session) return { ok: false, signIn: true }

      // One extra match, because the saved listing itself is usually the closest one.
      const result = await searchPropertiesByText(
        createServerSupabaseClient(session.accessToken),
        text,
        MAX_SIMILAR + 1,
      )
      if (!result.ok) {
        console.error(`[more-like-this] search failed: ${result.code}: ${result.message}`)
        return { ok: false, signIn: false }
      }
      return { ok: true, matches: result.matches }
    } catch (error) {
      console.error('[more-like-this] search failed unexpectedly', error)
      return { ok: false, signIn: false }
    }
  })

export type MoreLikeThisProps = {
  /** One row from the investor's shortlist; its property_id is the listing to compare against. */
  saved: SavedProperty
  /** sample_listings ids already on the investor's shortlist, so each Save button starts with the right label. */
  savedPropertyIds: ReadonlySet<string>
}

type State =
  | { status: 'loading' }
  | { status: 'error'; signIn: boolean }
  | { status: 'ready'; items: Array<PropertyMatch> }

export function MoreLikeThis({ saved, savedPropertyIds }: MoreLikeThisProps) {
  const findSimilar = useServerFn(findSimilarListings)
  const propertyId = saved.property_id
  // Same "{title}\n\n{description}" shape the listings were embedded from.
  const text = `${saved.listing.title}\n\n${saved.listing.description}`
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let ignore = false

    findSimilar({ data: { text } })
      .then((result) => {
        if (ignore) return
        if (!result.ok) {
          setState({ status: 'error', signIn: result.signIn })
          return
        }
        // Drop the saved listing itself, then keep at most three, best match first.
        const items = result.matches
          .filter((match) => match.id !== propertyId)
          .slice(0, MAX_SIMILAR)
        setState({ status: 'ready', items })
      })
      .catch((error: unknown) => {
        console.error('[more-like-this] could not load similar listings', error)
        if (!ignore) setState({ status: 'error', signIn: false })
      })

    return () => {
      ignore = true
    }
  }, [findSimilar, propertyId, text])

  return (
    <section aria-label={`More like ${saved.listing.title}`} className="grid gap-2">
      <h3 className="m-0 text-sm font-semibold text-[var(--sea-ink)]">More like this</h3>

      {state.status === 'loading' ? (
        <p role="status" className="m-0 text-sm text-[var(--sea-ink-soft)]">
          Looking for similar listings…
        </p>
      ) : null}

      {state.status === 'error' ? (
        <p role="alert" className="m-0 text-sm text-[var(--sea-ink-soft)]">
          {state.signIn
            ? 'Sign in to see similar listings.'
            : 'Similar listings could not be loaded. Try again later.'}
        </p>
      ) : null}

      {state.status === 'ready' && state.items.length === 0 ? (
        <p className="m-0 text-sm text-[var(--sea-ink-soft)]">No similar listings yet.</p>
      ) : null}

      {state.status === 'ready' && state.items.length > 0 ? (
        <ul className="m-0 grid list-none gap-1 p-0">
          {state.items.map((item) => (
            <li key={item.id} className="text-sm text-[var(--sea-ink)]">
              {/* Opens in place with the full listing and the same Save button as /search. */}
              <details className="rounded-lg border border-[var(--line)] px-3">
                <summary className="flex min-h-11 cursor-pointer items-center">
                  <span>
                    <span className="font-semibold">{item.title}</span>
                    {item.city ? (
                      <span className="text-[var(--sea-ink-soft)]"> · {item.city}</span>
                    ) : null}
                  </span>
                </summary>
                <div className="grid gap-2 pb-3">
                  {item.asking_price === null ? null : (
                    <p className="m-0 text-[var(--sea-ink-soft)]">
                      {formatCurrency(item.asking_price)}
                    </p>
                  )}
                  <p className="m-0 leading-6">{item.description}</p>
                  {/* Only this listing's id. The server decides who the investor is. */}
                  <SavePropertyButton
                    propertyId={item.id}
                    initiallySaved={savedPropertyIds.has(item.id)}
                  />
                </div>
              </details>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}

import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { getUser } from '../lib/auth/session'
import { formatCurrency } from '../lib/format'
import type { PropertyMatch } from '../lib/property-search'
import type { SearchErrorBody, SearchResponseBody } from './api/properties/search'

// Semantic search page. It only DISPLAYS what POST /api/properties/search returns:
// the order, rank and similarity all come from the server. Nothing here sorts, filters or scores.

export const Route = createFileRoute('/search')({
  // Same guard as /dashboard: sample listings are for signed-in users (docs/semantic-search-requirements.md).
  beforeLoad: async () => {
    const user = await getUser()
    if (!user) throw redirect({ to: '/login' })
    return { user }
  },
  component: SearchPage,
})

// Example queries 1-3 from docs/semantic-search-requirements.md.
const EXAMPLE_QUERIES = [
  'quiet cabin near water with good rental upside',
  'family-friendly home close to good schools',
  'downtown condo walkable to restaurants',
]

const SNIPPET_LENGTH = 160

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string; signIn: boolean }
  | { status: 'done'; query: string; results: Array<PropertyMatch> }

const inputClass =
  'h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-strong)] px-3 text-base font-normal text-[var(--sea-ink)]'
const buttonClass =
  'inline-flex h-11 items-center rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-5 text-sm font-semibold text-[var(--lagoon-deep)] disabled:opacity-60'
const alertClass =
  'm-0 rounded-lg border border-[var(--line)] bg-[var(--chip-bg)] px-3 py-2 text-sm font-semibold text-[var(--sea-ink)]'

function SearchPage() {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<SearchState>({ status: 'idle' })
  // Only the newest search may update the page, so a slow older reply can't overwrite a newer one.
  const latestRequest = useRef(0)

  async function runSearch(text: string) {
    const trimmed = text.trim()
    if (trimmed === '') {
      setState({ status: 'error', message: 'Type a description of the property you want.', signIn: false })
      return
    }

    const requestId = ++latestRequest.current
    setState({ status: 'loading' })
    try {
      const res = await fetch('/api/properties/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      })
      const data = (await res.json()) as SearchResponseBody | SearchErrorBody
      if (requestId !== latestRequest.current) return

      if (!res.ok || 'error' in data) {
        const message = 'error' in data ? data.error : 'Search failed. Try again.'
        setState({ status: 'error', message, signIn: res.status === 401 })
        return
      }
      // Display exactly what the server sent, in the order it sent it.
      setState({ status: 'done', query: data.query, results: data.results })
    } catch {
      if (requestId !== latestRequest.current) return
      setState({ status: 'error', message: 'Could not reach the search service. Try again.', signIn: false })
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void runSearch(query)
  }

  function tryExample(example: string) {
    setQuery(example)
    void runSearch(example)
  }

  const loading = state.status === 'loading'

  return (
    <main className="page-wrap grid gap-6 px-4 py-12">
      <section className="island-shell grid gap-4 rounded-2xl p-6 sm:p-8">
        <p className="island-kicker m-0">Sample listings</p>
        <h1 className="display-title m-0 text-3xl font-bold text-[var(--sea-ink)] sm:text-4xl">
          Search by what you mean
        </h1>
        <p className="m-0 max-w-3xl text-base leading-7 text-[var(--sea-ink-soft)]">
          Describe the place you want in everyday words. We match listings by meaning, so a
          “quiet cabin near water” can find a secluded shoreline retreat even if it never says
          “cabin.” Results come from made-up demo listings, not sponsors’ properties.
        </p>

        <form onSubmit={onSubmit} className="grid gap-3" noValidate>
          <label htmlFor="search-query" className="text-sm font-semibold text-[var(--sea-ink)]">
            What are you looking for?
          </label>
          <div className="flex flex-wrap gap-3">
            <input
              id="search-query"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={EXAMPLE_QUERIES[0]}
              maxLength={500}
              className={`${inputClass} min-w-0 flex-1`}
            />
            <button type="submit" disabled={loading} className={buttonClass}>
              {loading ? 'Searching…' : 'Search'}
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--sea-ink-soft)]">
          <span>Try:</span>
          {EXAMPLE_QUERIES.map((example) => (
            <button
              key={example}
              type="button"
              disabled={loading}
              onClick={() => tryExample(example)}
              className="rounded-full border border-[var(--line)] bg-[var(--chip-bg)] px-3 py-1 text-[var(--sea-ink)] disabled:opacity-60"
            >
              {example}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="results-heading" aria-live="polite" className="grid gap-4">
        <h2 id="results-heading" className="m-0 text-xl font-semibold text-[var(--sea-ink)]">
          Results
        </h2>

        {state.status === 'idle' ? (
          <p className="m-0 text-sm text-[var(--sea-ink-soft)]">Run a search to see ranked listings.</p>
        ) : null}

        {state.status === 'loading' ? (
          <p role="status" className="m-0 text-sm text-[var(--sea-ink-soft)]">
            Searching listings…
          </p>
        ) : null}

        {state.status === 'error' ? (
          <div className="grid gap-3">
            <p role="alert" className={alertClass}>
              {state.message}
            </p>
            {state.signIn ? (
              <Link to="/login" className={`${buttonClass} justify-self-start no-underline`}>
                Sign in
              </Link>
            ) : null}
          </div>
        ) : null}

        {state.status === 'done' && state.results.length === 0 ? (
          <p role="status" className={alertClass}>
            No listings matched “{state.query}”. Try describing the place differently.
          </p>
        ) : null}

        {state.status === 'done' && state.results.length > 0 ? (
          <>
            <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
              Top {state.results.length} for “{state.query}”, best match first. Similarity runs
              from 0 to 1; higher means closer in meaning.
            </p>
            <ol className="m-0 grid list-none gap-4 p-0">
              {state.results.map((result) => (
                <li key={result.id} className="island-shell grid gap-2 rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="m-0 text-lg font-semibold text-[var(--sea-ink)]">
                      #{result.rank} {result.title}
                    </h3>
                    <span className="text-sm font-semibold text-[var(--lagoon-deep)]">
                      Similarity {result.similarity.toFixed(3)}
                    </span>
                  </div>
                  <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
                    {[result.city, result.asking_price === null ? null : formatCurrency(result.asking_price)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <p className="m-0 text-base leading-7 text-[var(--sea-ink)]">
                    {result.description.length > SNIPPET_LENGTH
                      ? `${result.description.slice(0, SNIPPET_LENGTH).trimEnd()}…`
                      : result.description}
                  </p>
                </li>
              ))}
            </ol>
          </>
        ) : null}
      </section>
    </main>
  )
}

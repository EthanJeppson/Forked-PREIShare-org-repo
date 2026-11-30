import { formatCurrency } from '../../lib/format'
import type { PropertyMatch } from '../../lib/property-search'
import { SavePropertyButton } from '../listings/SavePropertyButton'

// Semantic search results, moved unchanged out of src/routes/search.tsx, plus
// one Save button per hit. It only DISPLAYS what POST /api/properties/search
// returned: the order, rank and similarity all come from the server. Nothing
// here searches, sorts, scores, or talks to the database; saving goes through
// SavePropertyButton and the existing server functions.

const SNIPPET_LENGTH = 160

export type SearchResultsProps = {
  /** The query the server says it searched for. */
  query: string
  /** Ranked matches from match_properties, best first. Each id is a sample_listings id. */
  results: Array<PropertyMatch>
  /** sample_listings ids already on the signed-in investor's shortlist. */
  savedPropertyIds: ReadonlySet<string>
}

export function SearchResults({ query, results, savedPropertyIds }: SearchResultsProps) {
  return (
    <>
      <p className="m-0 text-sm text-[var(--sea-ink-soft)]">
        Top {results.length} for “{query}”, best match first. Similarity runs
        from 0 to 1; higher means closer in meaning.
      </p>
      <ol className="m-0 grid list-none gap-4 p-0">
        {results.map((result) => (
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
            {/* Only this hit's listing id. The server decides who the investor is. */}
            <SavePropertyButton
              propertyId={result.id}
              initiallySaved={savedPropertyIds.has(result.id)}
            />
          </li>
        ))}
      </ol>
    </>
  )
}

import type { SupabaseClient } from '@supabase/supabase-js'
import { generateQueryEmbedding } from './embeddings/generate.ts'
import type { EmbeddingErrorCode } from './embeddings/types.ts'
import type { Database } from './supabase/types'

/**
 * SERVER ONLY. Semantic search over the sample listings.
 *
 * Text in, ranked listings out:
 *   1. The buyer's phrase is embedded by gte-small via generateQueryEmbedding (./embeddings/generate.ts),
 *      the same model and settings the listings were embedded with. No second embedding path.
 *   2. public.match_properties (supabase/migrations/20250315000001_match_properties_function.sql) ranks
 *      the stored listing embeddings by cosine distance, best first, and returns the top-K.
 *
 * Score direction: `similarity` = 1 - cosine distance, so HIGHER = closer meaning. Results arrive already
 * ordered best-first; `rank` 1 is the best match. Don't re-sort ascending by similarity.
 *
 * Pass in the signed-in user's client (createServerSupabaseClient(accessToken) from ../lib/supabase.server):
 * the function is SECURITY INVOKER and sample_listings is readable only by signed-in users.
 * Never returns a thrown error: check `ok`, then `code`.
 */

/** Same default and bounds as match_properties in SQL. */
export const DEFAULT_MATCH_COUNT = 5
export const MAX_MATCH_COUNT = 20

type MatchPropertiesRow = Database['public']['Functions']['match_properties']['Returns'][number]

/** One ranked search result. */
export type PropertyMatch = MatchPropertiesRow & {
  /** 1 = best match. */
  rank: number
}

export type PropertySearchErrorCode =
  /** Embedding the query failed; EMPTY_INPUT means a blank query, and no search ran. */
  | EmbeddingErrorCode
  /** The match_properties call failed (not applied, not signed in, wrong vector size, ...). */
  | 'SEARCH_FAILED'

export type PropertySearchResult =
  | { ok: true; matches: Array<PropertyMatch> }
  | { ok: false; code: PropertySearchErrorCode; message: string }

export async function searchPropertiesByText(
  supabase: SupabaseClient<Database>,
  query: string,
  matchCount: number = DEFAULT_MATCH_COUNT,
): Promise<PropertySearchResult> {
  // Blank queries stop inside generateQueryEmbedding (EMPTY_INPUT) before any model or database call.
  const embedded = await generateQueryEmbedding(query)
  if (!embedded.ok) {
    return { ok: false, code: embedded.code, message: embedded.message }
  }

  const { data, error } = await supabase.rpc('match_properties', {
    // pgvector reads the text form "[n1,n2,...]"; JSON.stringify of a number array produces exactly that.
    query_embedding: JSON.stringify(embedded.embedding),
    match_count: clampMatchCount(matchCount),
  })

  if (error) {
    return { ok: false, code: 'SEARCH_FAILED', message: `match_properties failed: ${error.message}` }
  }

  return {
    ok: true,
    matches: (data ?? []).map((row, index) => ({ ...row, rank: index + 1 })),
  }
}

/** Whole number between 1 and MAX_MATCH_COUNT; anything else falls back to the default or the nearest bound. */
function clampMatchCount(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MATCH_COUNT
  return Math.min(Math.max(Math.trunc(value), 1), MAX_MATCH_COUNT)
}

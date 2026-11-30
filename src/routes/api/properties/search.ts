import { createFileRoute } from '@tanstack/react-router'
import { getSession } from '../../../lib/auth/session'
import { searchPropertiesByText } from '../../../lib/property-search'
import type { PropertyMatch } from '../../../lib/property-search'
import { createServerSupabaseClient } from '../../../lib/supabase.server'

// POST /api/properties/search  with JSON body { "query": "quiet cabin near water" }
//
// The server door for semantic search. It does no ranking of its own: it checks the request,
// then calls searchPropertiesByText (src/lib/property-search.ts), which embeds the query with
// gte-small and runs public.match_properties. Results come back best-first, unchanged.
//
// Responses (always JSON):
//   200 { query, results: [{ id, title, description, city, asking_price, similarity, rank }] }
//       similarity = 1 - cosine distance, HIGHER = closer meaning; rank 1 = best.
//   400 { error, code: 'EMPTY_QUERY' | 'QUERY_TOO_LONG' | 'BAD_REQUEST', results: [] }
//   405 { error, code: 'METHOD_NOT_ALLOWED', results: [] }   for GET
//   401 { error, code: 'UNAUTHENTICATED', results: [] }   sample listings are for signed-in users
//   500 { error, code: 'SEARCH_UNAVAILABLE', results: [] } details go to the server log only

/** Long enough for any real buyer phrase; keeps one request from doing outsized embedding work. */
const MAX_QUERY_LENGTH = 500

export type SearchResponseBody = {
  query: string
  results: Array<PropertyMatch>
}

export type SearchErrorBody = {
  error: string
  code:
    | 'EMPTY_QUERY'
    | 'QUERY_TOO_LONG'
    | 'BAD_REQUEST'
    | 'METHOD_NOT_ALLOWED'
    | 'UNAUTHENTICATED'
    | 'SEARCH_UNAVAILABLE'
  results: []
}

function errorResponse(status: number, code: SearchErrorBody['code'], error: string): Response {
  const body: SearchErrorBody = { error, code, results: [] }
  return Response.json(body, { status })
}

export const Route = createFileRoute('/api/properties/search')({
  server: {
    handlers: {
      // Without this, a GET would fall through to the app's HTML shell. This route only answers POST.
      GET: () => errorResponse(405, 'METHOD_NOT_ALLOWED', 'Use POST with JSON { "query": "..." }.'),
      POST: async ({ request }) => {
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return errorResponse(400, 'BAD_REQUEST', 'Send JSON like { "query": "quiet cabin near water" }.')
        }

        const raw =
          typeof body === 'object' && body !== null && 'query' in body ? body.query : undefined
        const query = typeof raw === 'string' ? raw.trim() : ''
        if (query === '') {
          return errorResponse(400, 'EMPTY_QUERY', 'Type a description of the property you want.')
        }
        if (query.length > MAX_QUERY_LENGTH) {
          return errorResponse(
            400,
            'QUERY_TOO_LONG',
            `Keep the search under ${MAX_QUERY_LENGTH} characters.`,
          )
        }

        try {
          // Same session check as the /dashboard guard; the token lets RLS apply to the search.
          const session = await getSession()
          if (!session) {
            return errorResponse(401, 'UNAUTHENTICATED', 'Sign in to search sample listings.')
          }

          const result = await searchPropertiesByText(
            createServerSupabaseClient(session.accessToken),
            query,
          )
          if (!result.ok) {
            // EMPTY_INPUT can't happen here (checked above); everything else is a server-side problem.
            console.error(`property search failed: ${result.code}: ${result.message}`)
            return errorResponse(500, 'SEARCH_UNAVAILABLE', 'Search is unavailable right now. Try again shortly.')
          }

          const ok: SearchResponseBody = { query, results: result.matches }
          return Response.json(ok)
        } catch (err) {
          console.error('property search failed unexpectedly', err)
          return errorResponse(500, 'SEARCH_UNAVAILABLE', 'Search is unavailable right now. Try again shortly.')
        }
      },
    },
  },
})

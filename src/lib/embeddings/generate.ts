import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from './types.ts'
import type { EmbeddingResult, PropertyEmbeddingInput } from './types.ts'

/**
 * SERVER ONLY. Call this from server functions or local scripts, never from React components.
 *
 * Text in, meaning out: `generatePropertyEmbedding` turns a sample listing's title and description
 * into EMBEDDING_DIMENSIONS (384) numbers using gte-small, or returns a typed failure. It never throws.
 *
 * Where the model runs: a Supabase Edge Function named `embed` (supabase/functions/embed/index.ts).
 * This file only calls it over HTTPS. There is no outside provider and no provider API key.
 *
 * Environment variables (names only; values live in `.env.local` and Vercel, never in git):
 * - `SUPABASE_URL`: the project URL; the function lives at `<SUPABASE_URL>/functions/v1/embed`.
 * - `VITE_SUPABASE_ANON_KEY`: the public anon/publishable key, sent so Supabase accepts the call.
 * It does not read `SUPABASE_SERVICE_ROLE_KEY`.
 *
 * Manual check (run from the repo root, Node 22.18+ runs .ts files directly). It prints ok, dimensions or code:
 *   node --env-file=.env.local -e "import('./src/lib/embeddings/generate.ts').then(async (m) => { const r = await m.generatePropertyEmbedding({ title: 'Lakeside retreat', description: 'Quiet shoreline home with strong vacation-rental history.' }); console.log(r.ok, r.ok ? r.dimensions : r.code, r.ok ? m.assertEmbeddingDimension(r.embedding) : r.message) })"
 * Expect `true 384 true`. With the variables unset, expect `false MISSING_API_KEY ...`.
 */

const EMBED_FUNCTION_NAME = 'embed'
const REQUEST_TIMEOUT_MS = 15_000

/**
 * The one canonical recipe from docs/embedding-data-model.md: title, a blank line, then description,
 * each used exactly as stored (no trimming), so seeding, re-embedding and review all produce the same text.
 */
export function buildEmbeddingText(input: PropertyEmbeddingInput): string {
  return `${input.title}\n\n${input.description}`
}

/** True when `embedding` is exactly `expected` finite numbers (default: EMBEDDING_DIMENSIONS). */
export function assertEmbeddingDimension(
  embedding: unknown,
  expected: number = EMBEDDING_DIMENSIONS,
): embedding is Array<number> {
  return (
    Array.isArray(embedding) &&
    embedding.length === expected &&
    embedding.every((n) => typeof n === 'number' && Number.isFinite(n))
  )
}

/** Embed one sample listing's text. Check `result.ok`; on failure, `result.code` says why. */
export async function generatePropertyEmbedding(
  input: PropertyEmbeddingInput,
): Promise<EmbeddingResult> {
  if (input.title.trim() === '' || input.description.trim() === '') {
    return {
      ok: false,
      code: 'EMPTY_INPUT',
      message: 'Title and description must both contain text before a listing can be embedded.',
    }
  }
  return embedText(buildEmbeddingText(input))
}

/**
 * Embed a buyer's search phrase with the same model and settings as the listings.
 * Per docs/embedding-data-model.md the query is embedded as the query text alone (no listing recipe).
 * Blank or whitespace-only queries return EMPTY_INPUT without calling the provider.
 */
export async function generateQueryEmbedding(query: string): Promise<EmbeddingResult> {
  const text = query.trim()
  if (text === '') {
    return {
      ok: false,
      code: 'EMPTY_INPUT',
      message: 'Type a search phrase before searching.',
    }
  }
  return embedText(text)
}

/** Shared path for listings and queries: one provider call, one length check. */
async function embedText(text: string): Promise<EmbeddingResult> {
  const supabaseUrl = readEnv('SUPABASE_URL')
  const anonKey = readEnv('VITE_SUPABASE_ANON_KEY')
  if (!supabaseUrl || !anonKey) {
    return {
      ok: false,
      code: 'MISSING_API_KEY',
      message:
        'Set SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example) before generating embeddings.',
    }
  }

  let embedding: unknown
  try {
    embedding = await callEmbedFunction(supabaseUrl, anonKey, text)
  } catch (err) {
    return {
      ok: false,
      code: 'PROVIDER_ERROR',
      message: err instanceof Error ? err.message : 'Unknown error calling the embed function.',
    }
  }

  if (!assertEmbeddingDimension(embedding)) {
    const got = !Array.isArray(embedding)
      ? typeof embedding
      : embedding.length === EMBEDDING_DIMENSIONS
        ? 'the right length, but some values are not finite numbers'
        : `${embedding.length} values`
    return {
      ok: false,
      code: 'DIMENSION_MISMATCH',
      message: `Expected ${EMBEDDING_DIMENSIONS} finite numbers from ${EMBEDDING_MODEL}, got ${got}.`,
    }
  }

  return {
    ok: true,
    embedding,
    model: EMBEDDING_MODEL,
    dimensions: EMBEDDING_DIMENSIONS,
  }
}

/** Reads an env var without crashing where `process` doesn't exist (for example a browser). */
function readEnv(name: string): string | undefined {
  if (typeof process === 'undefined') return undefined
  const value = process.env[name]
  return value && value.trim() !== '' ? value : undefined
}

/**
 * Provider details stay here. Sends `{ input }` to the embed function and returns its `embedding` field
 * unchecked; the caller validates the length. The key goes in both headers Supabase accepts, so this works
 * with a legacy anon key or a newer publishable key. Error messages never include the key.
 */
async function callEmbedFunction(
  supabaseUrl: string,
  anonKey: string,
  text: string,
): Promise<unknown> {
  const url = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/${EMBED_FUNCTION_NAME}`

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({ input: text }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (err) {
    const reason = err instanceof Error && err.name === 'TimeoutError' ? 'timed out' : 'could not be reached'
    throw new Error(`The ${EMBED_FUNCTION_NAME} function ${reason}. Is it deployed?`, { cause: err })
  }

  if (!response.ok) {
    throw new Error(
      `The ${EMBED_FUNCTION_NAME} function answered HTTP ${response.status}. ` +
        (response.status === 401
          ? 'Check the key, or the function\'s "Verify JWT" setting.'
          : response.status === 404
            ? 'Is the function deployed under that name?'
            : 'See the function logs in the Supabase dashboard.'),
    )
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new Error(`The ${EMBED_FUNCTION_NAME} function did not return JSON.`)
  }

  if (typeof body !== 'object' || body === null || !('embedding' in body)) {
    throw new Error(`The ${EMBED_FUNCTION_NAME} function's reply has no "embedding" field.`)
  }
  return body.embedding
}

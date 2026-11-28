// Supabase Edge Function "embed": turns text into a gte-small embedding (384 numbers).
// Runs on Supabase (Deno), not in the app. Called by src/lib/embeddings/generate.ts.
// Deploy: Dashboard -> Edge Functions -> Deploy a new function -> name it "embed" -> paste this file.
// Uses Supabase's built-in AI, so no outside API key is needed.
// Excluded from the app's `npm run typecheck` (tsconfig.json) because it is Deno code.

import 'jsr:@supabase/functions-js/edge-runtime.d.ts'

// Same model and settings for listings and queries (docs/embedding-data-model.md):
// mean pooling + normalization on. Changing either changes the numbers.
const session = new Supabase.ai.Session('gte-small')

// gte-small reads roughly 512 tokens; much longer text is cut off anyway. Also limits misuse.
const MAX_INPUT_CHARS = 4000

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Use POST with JSON { "input": "..." }.' }, 405)

  let input: unknown
  try {
    input = (await req.json())?.input
  } catch {
    return json({ error: 'Body must be JSON: { "input": "..." }.' }, 400)
  }

  if (typeof input !== 'string' || input.trim() === '') {
    return json({ error: '"input" must be a non-empty string.' }, 400)
  }
  if (input.length > MAX_INPUT_CHARS) {
    return json({ error: `"input" is longer than ${MAX_INPUT_CHARS} characters.` }, 413)
  }

  const output = await session.run(input, { mean_pool: true, normalize: true })
  return json({ embedding: Array.from(output as ArrayLike<number>) })
})

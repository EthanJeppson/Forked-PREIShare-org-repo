/**
 * Seed PREIshare's sample listings with gte-small embeddings.
 *
 * What it does:
 *   1. Reads data/sample-properties.json and checks every listing against the table's rules.
 *   2. Embeds each listing with generatePropertyEmbedding (src/lib/embeddings/generate.ts), which calls
 *      the `embed` Supabase Edge Function. This file never calls an embedding API itself.
 *   3. Stops with exit code 1 if any embedding fails or is not exactly EMBEDDING_DIMENSIONS (384) numbers.
 *      Nothing is written in that case, so the table never gets a partial or wrong-size set.
 *   4. Writes ONE SQL file (to your system temp folder, outside the repo) that upserts every listing
 *      into public.sample_listings by its fixed id, then prints the file's path.
 *
 * Why SQL instead of inserting directly: the migration lets signed-in users only READ sample_listings,
 * and this project deliberately has no service-role helper (docs/pgvector-setup-plan.md, option (a)).
 * You apply the SQL yourself: Supabase Dashboard -> SQL Editor -> New query -> paste the file -> Run.
 *
 * Safe to re-run: rows are matched by their fixed ids (insert, or update if the id exists), and sample
 * rows whose id is no longer in the JSON are deleted. The table holds only made-up sample data.
 *
 * Run from the repo root (Node 22.18+ runs .ts files directly; no extra tools needed):
 *   node --env-file=.env.local scripts/seed-property-embeddings.ts
 * Needs SUPABASE_URL and VITE_SUPABASE_ANON_KEY (names only; values stay in .env.local).
 */
import { readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  assertEmbeddingDimension,
  generatePropertyEmbedding,
} from '../src/lib/embeddings/generate.ts'
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from '../src/lib/embeddings/types.ts'

/** One listing in data/sample-properties.json. Keys are the sample_listings column names. */
type SampleProperty = {
  id: string
  title: string
  description: string
  city: string | null
  asking_price: number | null
}

const DATA_FILE = path.join(process.cwd(), 'data', 'sample-properties.json')
const OUTPUT_FILE = path.join(tmpdir(), 'preishare-sample-listings-seed.sql')
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function main(): Promise<void> {
  const properties = await loadSampleProperties()
  console.log(`Loaded ${properties.length} sample listings from data/sample-properties.json`)

  const rows: Array<{ property: SampleProperty; embedding: Array<number> }> = []
  for (const property of properties) {
    const result = await generatePropertyEmbedding({
      title: property.title,
      description: property.description,
    })
    if (!result.ok) {
      fail(`${property.id}: embedding failed (${result.code}): ${result.message}`)
    }
    // generatePropertyEmbedding already checks this; checked again because a wrong-size vector must never be seeded.
    if (result.dimensions !== EMBEDDING_DIMENSIONS || !assertEmbeddingDimension(result.embedding)) {
      fail(
        `${property.id}: got ${result.embedding.length} numbers, but vector(${EMBEDDING_DIMENSIONS}) is required.`,
      )
    }
    console.log(`Embedded ${property.id}  dims=${result.embedding.length}  model=${result.model}`)
    rows.push({ property, embedding: result.embedding })
  }

  await writeFile(OUTPUT_FILE, buildSeedSql(rows), 'utf8')
  console.log(`\nAll ${rows.length} listings embedded with ${EMBEDDING_MODEL} (${EMBEDDING_DIMENSIONS} numbers each).`)
  console.log(`SQL written to: ${OUTPUT_FILE}`)
  console.log('Next: Supabase Dashboard -> SQL Editor -> New query -> paste that whole file -> Run.')
}

/** Reads the JSON and rejects anything the table would reject, before any embedding is made. */
async function loadSampleProperties(): Promise<Array<SampleProperty>> {
  let parsed: unknown
  try {
    parsed = JSON.parse(await readFile(DATA_FILE, 'utf8'))
  } catch (err) {
    fail(`Could not read ${DATA_FILE}: ${err instanceof Error ? err.message : String(err)}`)
  }

  const list =
    typeof parsed === 'object' && parsed !== null && 'properties' in parsed ? parsed.properties : undefined
  if (!Array.isArray(list) || list.length === 0) {
    fail('data/sample-properties.json needs a non-empty "properties" array.')
  }

  const seenIds = new Set<string>()
  return list.map((item: unknown, index): SampleProperty => {
    const where = `properties[${index}]`
    if (typeof item !== 'object' || item === null) fail(`${where} is not an object.`)
    const p = item as Record<string, unknown>

    if (typeof p.id !== 'string' || !UUID_PATTERN.test(p.id)) fail(`${where}.id must be a UUID.`)
    if (seenIds.has(p.id.toLowerCase())) fail(`${where}.id ${p.id} is used twice.`)
    seenIds.add(p.id.toLowerCase())

    for (const key of ['title', 'description'] as const) {
      const value = p[key]
      if (typeof value !== 'string' || value.trim() === '') fail(`${where}.${key} must be non-empty text.`)
    }
    if (p.city !== null && p.city !== undefined && typeof p.city !== 'string') {
      fail(`${where}.city must be text or null.`)
    }
    if (
      p.asking_price !== null &&
      p.asking_price !== undefined &&
      !(typeof p.asking_price === 'number' && Number.isFinite(p.asking_price) && p.asking_price > 0)
    ) {
      fail(`${where}.asking_price must be a number greater than 0, or null.`)
    }

    return {
      id: p.id,
      title: p.title as string,
      description: p.description as string,
      city: typeof p.city === 'string' ? p.city : null,
      asking_price: typeof p.asking_price === 'number' ? p.asking_price : null,
    }
  })
}

/** One transaction: upsert every listing by id, remove samples no longer in the JSON, then show the result. */
function buildSeedSql(rows: Array<{ property: SampleProperty; embedding: Array<number> }>): string {
  const values = rows
    .map(({ property: p, embedding }) =>
      [
        `  (${sqlText(p.id)}::uuid`,
        `   ${sqlText(p.title)}`,
        `   ${sqlText(p.description)}`,
        `   ${p.city === null ? 'null' : sqlText(p.city)}`,
        `   ${p.asking_price === null ? 'null' : p.asking_price.toFixed(2)}`,
        `   ${sqlText(`[${embedding.join(',')}]`)}::extensions.vector(${EMBEDDING_DIMENSIONS})`,
        `   ${sqlText(EMBEDDING_MODEL)})`,
      ].join(',\n'),
    )
    .join(',\n')
  const ids = rows.map(({ property }) => `${sqlText(property.id)}::uuid`).join(', ')

  return `-- Generated by scripts/seed-property-embeddings.ts. Do not edit or commit; re-run the script instead.
-- Paste into Supabase Dashboard -> SQL Editor -> New query, then Run.
-- ${rows.length} sample listings, each with a ${EMBEDDING_MODEL} embedding of ${EMBEDDING_DIMENSIONS} numbers.

begin;

insert into public.sample_listings (id, title, description, city, asking_price, embedding, embedding_model)
values
${values}
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  city = excluded.city,
  asking_price = excluded.asking_price,
  embedding = excluded.embedding,
  embedding_model = excluded.embedding_model;

-- Keep the table equal to data/sample-properties.json: remove samples whose id is no longer listed.
delete from public.sample_listings where id not in (${ids});

commit;

-- Check: expect ${rows.length} listings, ${rows.length} embeddings, and dims = ${EMBEDDING_DIMENSIONS}.
select count(*) as listings,
       count(embedding) as embeddings,
       min(extensions.vector_dims(embedding)) as dims
from public.sample_listings;
`
}

/** A SQL text literal: wraps in single quotes and doubles any quote inside. */
function sqlText(value: string): string {
  return `'${value.replaceAll("'", "''")}'`
}

function fail(message: string): never {
  console.error(`Seed stopped: ${message}`)
  process.exit(1)
}

main().catch((err: unknown) => {
  fail(err instanceof Error ? err.message : String(err))
})

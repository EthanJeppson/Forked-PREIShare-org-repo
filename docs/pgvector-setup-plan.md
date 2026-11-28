# PREIshare pgvector setup plan

## Purpose

This plan covers turning on vector storage for semantic property search in Supabase PostgreSQL with pgvector, aligned with `docs/embedding-data-model.md`. It is the contract for the **next** step, where a coding agent writes the real SQL migration. This file is a plan: its ordered steps, column list, and check intents are decisions. The SQL snippets in the verification section are sketches the migration step may refine. No search UI, API, or embedding code is part of this plan.

## Source of truth

| Item | Value (copied from `docs/embedding-data-model.md`) |
| --- | --- |
| Table | `public.sample_listings` (new; sponsors' `public.property_listings` is **not** touched) |
| Embedding column | `embedding` |
| Model-tag column | `embedding_model` (always `gte-small` for now) |
| Embedding model | `gte-small`, via Supabase's built-in AI in an Edge Function (free within plan limits; no outside API key) |
| Embedding dimension | **384** |
| Ranking style | Cosine. Sort by cosine **distance**, smallest first, and show **similarity** = 1 − distance (see "Similarity approach") |

If this plan and the data model doc ever disagree, the data model doc wins. Fix the disagreement before writing SQL.

## How the migration will be applied

As with the sponsors migration (`docs/handoff/sprint4-auth-listings-decisions.md`): open Supabase Dashboard → **SQL Editor** → **New query**, paste the whole new migration file, and run it. This repo has no Supabase CLI setup (`supabase/config.toml`), so no database connection string is needed.

- The migration is a **new file**: `supabase/migrations/20250315000000_enable_pgvector_properties.sql` (the name the course requires). Its timestamp is earlier than the sponsors file's, which is harmless: migrations here are applied by hand in the SQL Editor, and this table doesn't depend on `property_listings`.
- The existing file `supabase/migrations/20250321000000_sponsors_properties_rls.sql` must **not** be edited.
- The whole migration is one file. It is written to be safe to re-run (`if not exists`, and the policy is replaced rather than duplicated), and it never drops a table or data.

## Migration goals (what "done" means)

1. The pgvector extension (`vector`) is enabled in the database.
2. `public.sample_listings` exists with exactly the columns in step 2 below, including `embedding` as a 384-length vector.
3. `embedding` and `embedding_model` may be empty (null) until the seed/backfill step runs, but they're always empty together or set together.
4. Signed-in users can **read** sample listings. Anonymous visitors get nothing. Nobody can write through the app.
5. The verification checks below pass in the SQL Editor.

A similarity search function (`match_properties`-style) is **not** part of this migration. It comes in a later step, as its own migration.

## Safe migration order (must not be reordered)

| Order | Step | Why this order |
| ---: | --- | --- |
| 1 | Enable extension `vector` | The `vector` column type and its distance operators don't exist until the extension is on. Creating the table first would fail. |
| 2 | Create table `public.sample_listings` with all columns, including `embedding` | Needs step 1 for the `vector(384)` type. The table has to exist before any security rules can be attached to it. |
| 3 | Turn on Row Level Security, set grants, add the read policy | Rules attach to an existing table. Doing this in the same migration means the table is never readable by `anon`, even briefly. |
| 4 | Vector index: **skipped** for the demo (see "Index recommendation") | An index needs the column to exist. At demo scale it isn't needed. |
| 5 | Run the verification checks (by hand, in the SQL Editor, *after* the migration) | Proves the schema is right before any seed data or app code depends on it. |

**Do not** create the vector column before enabling the extension. **Do not** invent a second dimension, a second embedding column, or a different table name.

### Step 1: enable pgvector

- Enable the `vector` extension **only if it isn't already enabled**, installed into Supabase's `extensions` schema, which is Supabase's recommended home for extensions.
- Because it lives in `extensions`, the migration should name the type in full as `extensions.vector(384)`, so it works no matter what search path is active.

### Step 2: create `public.sample_listings`

Columns, in this order:

| Column | Type | Null? | Default | Rule |
| --- | --- | --- | --- | --- |
| `id` | uuid | not null | `gen_random_uuid()` | Primary key |
| `title` | text | not null | none | Must not be blank (not empty after trimming spaces) |
| `description` | text | not null | none | Must not be blank (not empty after trimming spaces) |
| `city` | text | null allowed | none | Display only |
| `asking_price` | numeric(14, 2) | null allowed | none | Empty or greater than 0 (same rule and size as `property_listings.asking_price`) |
| `created_at` | timestamptz | not null | `now()` | Set by the database |
| `embedding` | `extensions.vector(384)` | null allowed | none | See the pairing rule below |
| `embedding_model` | text | null allowed | none | See the pairing rule below |

Table-level rule (a check constraint): **`embedding` and `embedding_model` are both null or both not null.** One is never set without the other.

Not in this table: `owner_id` or any link to `auth.users`, `updated_at`, status, photos, beds/baths, address lines, or any filter field.

Name each constraint `sample_listings_<column>_check`, matching the existing migration's naming style, so failures are easy to read.

### Step 3: Row Level Security and grants

Following the same pattern as the sponsors migration:

- Turn on Row Level Security for `public.sample_listings`.
- Remove all default access from `public`, `anon`, and `authenticated` (Supabase grants new tables to these roles by default).
- Grant **only `select`** to `authenticated`.
- Add one policy, `sample_listings_select_authenticated`: role `authenticated`, command select, allows every row. These are public demo rows with no owner.
- **No** insert, update, or delete grants or policies for `anon` or `authenticated`. Seed rows and embeddings are written outside the app (see "Environment values").

## Similarity approach (beginner demo)

- **Choice: cosine.** In pgvector, the `<=>` operator gives the **cosine distance** between two vectors: 0 means the same direction (same meaning), and bigger numbers mean less alike.
- **Sort rule for all later search SQL:** order by cosine distance **ascending** (smallest first = best match). For display, show **similarity = 1 − distance** (larger = better). This settles the "distance or similarity?" question from `docs/vector-search-learner-notes.md` §5: the search *sorts* by distance and *shows* similarity, and it must say so.
- **Why cosine:** it compares the *direction* of two lists of numbers ("what is this about?") and ignores how long the text was. It's the usual default for text embeddings. Because `gte-small` is requested with normalization on, cosine ranking is the natural fit.
- **Tradeoff:** at sample scale (about 8–20 rows), the database simply compares the query with **every** row (an exact scan). That's always correct and needs no setup. At thousands or millions of rows, an approximate index makes search much faster but adds setup and can occasionally miss the true best match. This tutorial picks correctness and simple SQL over speed.
- **Note for the later search-function step:** because the operator lives in the `extensions` schema, a function with a locked-down search path must reference it explicitly (or include `extensions` in its search path).

## Index recommendation

- **Demo scale (tens of rows): no vector index.** An exact scan of 8–20 rows is instant, and it always returns the true nearest listings, which makes the brief's pass/fail checks trustworthy.
- **If listings grow large later** (roughly thousands of rows or more): add an approximate index in a **separate, later** migration, created after the column exists and after most rows have embeddings. Its operator class must match the cosine choice, and it must be built for the same dimension (384). That's out of scope for this tutorial.

## Environment values (names only, no values in this file)

| Name | Needed for this migration? | Where it lives | Notes |
| --- | --- | --- | --- |
| *(none)* | **No env vars needed** | — | The migration is pasted into the Supabase SQL Editor while signed in to the dashboard. |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Later (search page) | `.env.local`, Vercel | Already exist. Public, browser-safe. |
| `SUPABASE_URL` | Later (search server code) | `.env.local`, Vercel | Already exists. The server queries as the signed-in user, so the `authenticated` read policy above is what lets search read rows. |
| *(no embedding provider key)* | — | — | `gte-small` runs inside Supabase, so **no outside API key is needed**. The Edge Function's address is built from the existing `SUPABASE_URL`. If the embedding step finds it needs any new variable, it adds the name to `.env.example` and `docs/env-var-checklist.md` in that same change. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Not planned** | — | No code reads it, and this plan does not change that. |

**Open: who writes seed rows and embeddings?** Writes need more than the `authenticated` read access above. The seed step must pick one option, with director approval:

- (a) A local script generates the embeddings and prints SQL, which is pasted into the SQL Editor. No service-role key is involved.
- (b) A local-only script that uses a server-only key, with a written reason. This would be the first code to read `SUPABASE_SERVICE_ROLE_KEY`.

Option (a) needs no new secret in the app and is the default unless the director decides otherwise.

## Verification checks (run in the SQL Editor after the migration)

Each check has an intent and a sketch. The migration step may refine the exact SQL, but every intent must be covered. Results are recorded as **NOT RUN** until a human runs them on the real project.

1. **Extension installed:** `vector` appears in the list of installed extensions, in the `extensions` schema.
2. **Column shape:** `sample_listings` has exactly the 8 columns from step 2, and `embedding`'s type shows as `vector(384)`.
3. **Null embedding allowed:** a row with title and description but no embedding or model inserts successfully (inside a transaction that is rolled back, so no test data stays behind).
4. **Pairing rule enforced:** a row with `embedding_model` set but `embedding` empty is **rejected**.
5. **Blank text rejected:** a row whose title is only spaces is **rejected**.
6. **RLS and access:** RLS is on, there is exactly one policy (select, for `authenticated`), `anon` has no grants, and `authenticated` has only `select`.
7. **Operator smoke test:** comparing two tiny literal vectors with `<=>` returns a number, which proves pgvector's operators work.

Sketch (illustrative only):

```sql
-- 1) extension present, and which schema it lives in
select e.extname, n.nspname as schema
from pg_extension e join pg_namespace n on n.oid = e.extnamespace
where e.extname = 'vector';

-- 2) column shape, including the vector size
select a.attname as column_name, format_type(a.atttypid, a.atttypmod) as type, a.attnotnull as not_null
from pg_attribute a
where a.attrelid = 'public.sample_listings'::regclass and a.attnum > 0 and not a.attisdropped
order by a.attnum;

-- 3) null embedding allowed (rolled back, leaves nothing behind)
begin;
insert into public.sample_listings (title, description) values ('Check row', 'A temporary row for the null check.');
rollback;

-- 6) RLS, policies, grants
select relrowsecurity from pg_class where oid = 'public.sample_listings'::regclass;
select policyname, roles, cmd from pg_policies where tablename = 'sample_listings';
select grantee, privilege_type from information_schema.role_table_grants
where table_name = 'sample_listings' and grantee in ('anon', 'authenticated');

-- 7) operator smoke test (tiny vectors, not 384)
select '[1,2,3]'::extensions.vector <=> '[1,2,4]'::extensions.vector as cosine_distance;
```

Checks 4 and 5 should each show a constraint error, which is the expected result.

## Out of scope for this migration plan

- Generating real embeddings, writing or deploying the Supabase Edge Function that runs `gte-small`, or any TypeScript (later steps)
- Seed or sample data rows (the seed step)
- The `match_properties`-style search function (a later migration)
- Search API routes and the React search page
- Any change to `property_listings`, its RLS, or its migration
- A vector index, or tuning one
- Write policies for app users, roles, owners, or admin screens
- Hybrid keyword + vector ranking, filters, or re-ranking
- Adding a Supabase CLI setup, CI, or new npm packages

## Consistency checklist (both docs)

- [ ] Table `public.sample_listings`, columns `embedding` and `embedding_model`, model `gte-small`, and dimension 384 are identical here and in `docs/embedding-data-model.md`
- [ ] Order is extension → table → RLS/grants, with no index and the checks afterwards
- [ ] The pairing rule (both embedding fields empty or both set) is in the column plan and in the checks
- [ ] Environment section names variables only; no values appear anywhere
- [ ] `property_listings` and its migration are untouched

## Handoff to next step

The migration-writing agent must implement **only** steps 1–3, in one new migration file, using the exact names, column list, constraints, and dimension above. It must not add an index, seed rows, or a search function, and it must not silently change the vector size or table name. Afterwards, a human runs checks 1–7 in the SQL Editor and reports the results. Until then, every check stays NOT RUN.

-- Semantic search storage: turn on pgvector and create the sample listings table.
-- Implements docs/pgvector-setup-plan.md (steps 1-3) and docs/embedding-data-model.md (the data model wins on any difference).
-- Lesson name mapping: the lesson's "properties" table is public.sample_listings in this repo, a separate,
-- made-up demo set. Sponsors' public.property_listings is NOT touched by this file.
-- How to apply: Supabase Dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
-- Safe to re-run: every step uses IF NOT EXISTS or replaces its own policy, and nothing here drops a table or data.
-- Not in this file (later steps): seed rows, embeddings, the match_properties search function, any vector index.

begin;

-- Step 1. pgvector is an add-on ("extension") that teaches Postgres a new column type, vector,
-- plus operators that measure how close two vectors are (for example <=> for cosine distance).
-- It must be on before any vector column can exist. Supabase keeps extensions in the "extensions" schema.
create extension if not exists vector with schema extensions;

-- Step 2. One row per made-up sample listing that semantic search can rank.
create table if not exists public.sample_listings (
  id uuid primary key default gen_random_uuid(),
  -- What people read. These raw texts are kept as written so a listing can always be re-embedded.
  title text not null,
  description text not null,
  -- Display only. Never filters, and never part of the embedding.
  city text,
  asking_price numeric(14, 2),
  created_at timestamptz not null default now(),
  -- The embedding: 384 numbers that stand for the meaning of "{title}\n\n{description}".
  -- 384 is the size the gte-small model returns. It must match the model used for queries too;
  -- never change 384 here without changing the model, the data model doc, and the TypeScript code together.
  embedding extensions.vector(384),
  -- Which model made this row's embedding (for now always 'gte-small'), so mixed models can be caught.
  embedding_model text,

  constraint sample_listings_title_check
    check (btrim(title) <> ''),
  constraint sample_listings_description_check
    check (btrim(description) <> ''),
  constraint sample_listings_asking_price_check
    check (asking_price is null or asking_price > 0),
  -- Empty together before the seed/backfill step, set together after it. Never one without the other.
  constraint sample_listings_embedding_check
    check ((embedding is null) = (embedding_model is null))
);

comment on table public.sample_listings is
  'PREIshare made-up sample listings for semantic search demos. Not sponsor data; no owner.';
comment on column public.sample_listings.embedding is
  'gte-small embedding (384 numbers) of title + blank line + description. Null until seeded.';
comment on column public.sample_listings.embedding_model is
  'Model that produced embedding (gte-small). Set together with embedding.';

-- Step 3. Row Level Security: signed-in users may read; nobody writes through the app.
alter table public.sample_listings enable row level security;

-- Supabase grants new public tables to anon and authenticated by default.
-- Start from nothing, then give signed-in users read access only.
-- Seed rows and embeddings are written outside the app (see the open question in docs/pgvector-setup-plan.md).
revoke all on public.sample_listings from public, anon, authenticated;
grant select on public.sample_listings to authenticated;

-- Every sample row is public demo data with no owner, so any signed-in user may read every row.
-- Dropped first so re-running the file replaces the policy instead of failing.
drop policy if exists "sample_listings_select_authenticated" on public.sample_listings;
create policy "sample_listings_select_authenticated"
  on public.sample_listings
  for select
  to authenticated
  using (true);

-- Step 4 (vector index) is deliberately skipped: with about 8-20 rows, comparing the query to every row
-- is instant and always exact. See "Index recommendation" in docs/pgvector-setup-plan.md.

commit;

-- Review checklist against docs/pgvector-setup-plan.md (file review, not a live test):
-- [x] Extension vector enabled before any vector column (step 1, then step 2).
-- [x] Table public.sample_listings with exactly 8 columns: id, title, description, city, asking_price,
--     created_at, embedding, embedding_model.
-- [x] embedding is extensions.vector(384), matching docs/embedding-data-model.md (gte-small).
-- [x] Checks: non-blank title/description, asking_price null or > 0, embedding + embedding_model paired.
-- [x] RLS on; anon has nothing; authenticated has select only; one select policy.
-- [x] No index, no seed rows, no search function, no change to property_listings.
-- Live checks 1-7 in docs/pgvector-setup-plan.md: NOT RUN until run in the Supabase SQL Editor.

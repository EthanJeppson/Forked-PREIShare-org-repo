-- Semantic search: rank sample listings by how close their meaning is to a buyer's query.
-- Implements the search rule in docs/pgvector-setup-plan.md ("Similarity approach") and
-- docs/vector-search-learner-notes.md section 7 (the assessment questions for match_properties).
-- Needs 20250315000000_enable_pgvector_properties.sql applied first (pgvector + public.sample_listings).
-- How to apply: Supabase Dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
-- Safe to re-run: "create or replace" updates the function in place; grants are reset each time.

begin;

-- match_properties(query_embedding, match_count)
--   query_embedding: the buyer's query, embedded by gte-small (384 numbers; the app does this step).
--   match_count:     how many results to return (top-K). Default 5, kept between 1 and 20.
--
-- Scoring and order (read this before changing anything):
--   * <=> is pgvector's COSINE DISTANCE operator: 0 = same meaning, larger = less alike.
--   * Rows are ORDERED BY that distance ASCENDING, so the best match comes first.
--   * The returned "similarity" column is 1 - distance, so HIGHER similarity = better match.
--     Ordering by distance ascending and showing similarity descending are the same ranking.
--   * Ties are broken by id so the same query on the same data always returns the same order.
--
-- Safety:
--   * SECURITY INVOKER: runs with the caller's own rights, so the table's RLS still applies
--     (signed-in users can read sample_listings; anonymous visitors cannot).
--   * search_path = '': nothing is looked up implicitly; every table, type and operator below is
--     written with its schema (public., extensions.).
--   * STABLE: it only reads data.
create or replace function public.match_properties(
  query_embedding extensions.vector(384),
  match_count integer default 5
)
returns table (
  id uuid,
  title text,
  description text,
  city text,
  asking_price numeric,
  similarity double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    s.id,
    s.title,
    s.description,
    s.city,
    s.asking_price,
    -- Convert cosine distance to similarity so higher = more alike.
    (1 - (s.embedding operator(extensions.<=>) query_embedding))::double precision as similarity
  from public.sample_listings as s
  -- Only rows that have an embedding from the model queries use (docs/embedding-data-model.md):
  -- rows without one, or made by another model, can't be compared fairly, so they are left out.
  where s.embedding is not null
    and s.embedding_model = 'gte-small'
  -- Best match first: smallest cosine distance. Same order as highest similarity.
  order by s.embedding operator(extensions.<=>) query_embedding asc, s.id asc
  -- Top-K: default 5; never less than 1 or more than 20.
  limit least(greatest(coalesce(match_count, 5), 1), 20);
$$;

comment on function public.match_properties(extensions.vector, integer) is
  'Top-K sample listings by cosine distance to a gte-small query embedding (384). Returns similarity = 1 - distance; higher is better.';

-- New functions are executable by everyone by default. Allow signed-in users only.
revoke all on function public.match_properties(extensions.vector, integer) from public, anon, authenticated;
grant execute on function public.match_properties(extensions.vector, integer) to authenticated;

commit;

-- Review checklist (file review, not a live test):
-- [x] Parameter type extensions.vector(384) matches sample_listings.embedding and EMBEDDING_DIMENSIONS.
-- [x] Operator <=> (cosine distance) matches docs/pgvector-setup-plan.md; ORDER BY distance ASC = best first.
-- [x] Column is named similarity and equals 1 - distance, so higher = better (no direction mismatch).
-- [x] Null embeddings and other models excluded.
-- [x] Top-K limit, clamped 1..20; ties broken by id for repeatable results.
-- [x] SECURITY INVOKER, STABLE, search_path = ''; execute granted to authenticated only.
-- Live checks: NOT RUN until run in the Supabase SQL Editor.

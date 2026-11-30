-- Saved Properties: a private shortlist, one row per "this signed-in investor saved that listing".
-- Implements docs/saved-properties/feature-brief.md; the contract for later steps is docs/saved-properties/data-model.md.
-- Adds ONLY public.saved_properties. It does not create, alter or drop any listings table.
-- Listings target: the EXISTING public.sample_listings (director decision recorded in the feature brief:
-- the rows that /search ranks). It is created in 20250315000000_enable_pgvector_properties.sql, not here.
-- How to apply: Supabase Dashboard -> SQL Editor -> New query -> paste this whole file -> Run,
-- on the existing PREIshare project only. Needs 20250315000000_enable_pgvector_properties.sql applied first.
-- Safe to re-run: the table and index use IF NOT EXISTS, and each saved_properties policy is dropped then recreated.

begin;

create table if not exists public.saved_properties (
  id uuid primary key default gen_random_uuid(),
  -- The signed-in investor who saved the listing. Policies compare this to auth.uid().
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The saved listing. Must already exist; deleting the listing deletes the saved row too.
  property_id uuid not null references public.sample_listings (id) on delete cascade,
  created_at timestamptz not null default now(),

  -- The same investor cannot save the same listing twice.
  constraint saved_properties_user_property_unique unique (user_id, property_id)
);

-- "Show my saves" looks up by user_id.
create index if not exists saved_properties_user_id_idx
  on public.saved_properties (user_id);

comment on table public.saved_properties is
  'Private per-investor shortlist. Each signed-in user can read and change only their own rows.';

alter table public.saved_properties enable row level security;

-- Supabase grants new public tables to anon and authenticated by default.
-- Start from nothing, then give signed-in users only the four row operations.
-- (TRUNCATE is deliberately not granted: it ignores RLS.)
revoke all on public.saved_properties from public, anon, authenticated;
grant select, insert, update, delete on public.saved_properties to authenticated;

-- (select auth.uid()) is the same value as auth.uid(); the wrapper lets Postgres evaluate it once per query.
-- Each policy is dropped first so re-running the file replaces it instead of failing.
drop policy if exists "saved_properties_select_own" on public.saved_properties;
create policy "saved_properties_select_own"
  on public.saved_properties
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "saved_properties_insert_own" on public.saved_properties;
create policy "saved_properties_insert_own"
  on public.saved_properties
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "saved_properties_update_own" on public.saved_properties;
create policy "saved_properties_update_own"
  on public.saved_properties
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "saved_properties_delete_own" on public.saved_properties;
create policy "saved_properties_delete_own"
  on public.saved_properties
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

commit;

-- Review checklist against docs/saved-properties/data-model.md (file review, not a live test):
-- [x] Creates only public.saved_properties: columns id, user_id, property_id, created_at.
-- [x] user_id -> auth.users(id) on delete cascade; property_id -> public.sample_listings(id) on delete cascade.
-- [x] unique (user_id, property_id); index on user_id.
-- [x] RLS on; anon and public have no privileges and no policy; authenticated has select/insert/update/delete.
-- [x] SELECT, INSERT, UPDATE, DELETE policies all compare user_id to auth.uid() for authenticated only.
-- [x] INSERT has WITH CHECK; UPDATE has USING and WITH CHECK. No allow-every-row policy.
-- [x] No listings table, extension, vector column or search function is created or changed. No secrets.
-- Live checks in docs/saved-properties/data-model.md: NOT RUN until run in the Supabase SQL Editor.

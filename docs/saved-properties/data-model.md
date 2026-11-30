# Saved properties data model

The contract later steps type against: the Save and Remove controls, the /saved page and More like this. Column names stay `id`, `user_id`, `property_id` and `created_at`. Rename nothing without updating this file and the migration together.

Related: [feature-brief.md](feature-brief.md) (actor, do-not-recreate list, topic split).

## Migration file

- Path: `supabase/migrations/20260415000000_saved_properties.sql`
- Creates: `public.saved_properties`, the unique pair `(user_id, property_id)`, an index on `user_id`, row level security, table grants and four policies, all in one transaction (`begin` / `commit`).
- Does not create: `properties`, `property_listings` or `sample_listings`, pgvector, an embedding column, or `match_properties`. It does not alter or drop any existing table, and it does not touch `.github/workflows/pr-ci.yml`.

## Columns (later steps must keep these names)

| Column | Type | Rule |
| --- | --- | --- |
| `id` | uuid | primary key, default `gen_random_uuid()` |
| `user_id` | uuid | not null, references `auth.users(id)` on delete cascade, compared to `auth.uid()` by every policy |
| `property_id` | uuid | not null, references the EXISTING `public.sample_listings(id)` on delete cascade |
| `created_at` | timestamptz | not null, default `now()` |

- Unique pair: `saved_properties_user_property_unique` on `(user_id, property_id)`. The same investor cannot save the same listing twice. A second save fails, and the app should treat that as "already saved".
- Index: `saved_properties_user_id_idx` on `(user_id)`, so "show my saves" doesn't scan every investor's rows.
- Delete rules: if the user is deleted from `auth.users`, or the listing is deleted from `sample_listings`, their saved rows are deleted too.

## Foreign key target

- Listings table used: `public.sample_listings`. The lesson's `public.properties` does not exist in this repo.
- Why this name: the feature brief records the director decision (2026-11-30) that the shortlist saves the rows `/search` and `match_properties` rank, and those live in `sample_listings`, created by `supabase/migrations/20250315000000_enable_pgvector_properties.sql`. `property_listings` is owner-only (an investor can read only listings they own) and has no embedding, so More like this could not work from it.
- This migration does not CREATE that table: yes. It only references it.

## Policies (plain language)

| Policy | Action | Who | Rule | In one sentence |
| --- | --- | --- | --- | --- |
| `saved_properties_select_own` | SELECT | authenticated | USING `user_id = auth.uid()` | A signed-in investor sees only the saved rows that carry their own user id; other investors' rows are invisible. |
| `saved_properties_insert_own` | INSERT | authenticated | WITH CHECK `user_id = auth.uid()` | A new saved row is refused unless its `user_id` is the person making the request, so nobody can save "as" someone else. |
| `saved_properties_update_own` | UPDATE | authenticated | USING and WITH CHECK `user_id = auth.uid()` | USING means an investor can only touch their own rows, and WITH CHECK means they can't change a row so that it belongs to someone else. |
| `saved_properties_delete_own` | DELETE | authenticated | USING `user_id = auth.uid()` | An investor can remove only their own saved rows. |
| (none) | any | anon | no policy; all privileges revoked | A visitor who is not signed in has no access to the table at all. |

- No policy allows every row: there is no `true` condition anywhere.
- The SQL writes `(select auth.uid())`. It is the same value as `auth.uid()`, wrapped so Postgres works it out once per query, which matches `20250321000000_sponsors_properties_rls.sql`.
- Grants: `revoke all` from `public`, `anon` and `authenticated`, then `grant select, insert, update, delete` to `authenticated`. TRUNCATE is not granted because it ignores RLS.

## Second-pass review

- Agent self-check (agent-run, 2026-11-30, file read only, not a live test): the file creates only `saved_properties`. Every policy compares `user_id` to `auth.uid()`. INSERT has WITH CHECK, and UPDATE has USING and WITH CHECK. There is no allow-every-row policy, no anon policy, no extension, no vector column, no search function and no secrets.
- Reviewed SQL before apply (director): yes (director-reported)
- Reviewer: Ethan Jeppson
- Date: 2026-11-30
- Problems sent back to the agent: none

## Apply status

- Existing Supabase project label only (no URL with a key, no password): PREIshare
- Applied / Not applied yet: Applied 2026-11-30 by the director in the SQL Editor (director-reported). The migration file is now applied and must not be edited; any change goes in a new migration.
- New Supabase project created: no

### Checks to run after apply (SQL Editor, read-only)

Result: all three checks passed (director-reported, 2026-11-30). The agent did not run them and has no live database access. The migration's closing comment still says "NOT RUN": it was written before the apply and is left unchanged because the file is applied.

1. Table exists and RLS is on: `select relname, relrowsecurity from pg_class where oid = 'public.saved_properties'::regclass;` should return one row with `relrowsecurity = true`.
2. Exactly four policies, all for `authenticated`: `select policyname, cmd, roles, qual, with_check from pg_policies where tablename = 'saved_properties' order by policyname;`
3. The foreign keys point at the existing tables: `select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.saved_properties'::regclass;` should show `auth.users(id)` and `sample_listings(id)`, both `ON DELETE CASCADE`, plus the unique pair.

## Risks

- A hidden Save button is not isolation. These policies are.
- The service role bypasses RLS. That key is not in this repo, and no code reads `SUPABASE_SERVICE_ROLE_KEY`.
- Saving needs a real `sample_listings` id. Those rows are seeded outside the app, so an empty table means there is nothing to save.
- Whether a signed-in investor can actually see another investor's rows still untested. The three checks confirm that the table, RLS, policies and keys exist, not how two accounts behave. A two-account check is NOT RUN.

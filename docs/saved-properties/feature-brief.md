# Saved Properties feature brief

Status: topic 1 draft. This topic builds the shortlist. It does not merge the shortlist.
Branch: feature/saved-properties

This brief is the contract for the rest of the topic. Check it before any new table, route or control is created.

## Actor

The only actor is the signed-in investor: the person who is logged in and chooses to save a property.

- That person may read and change only their own shortlist.
- Another investor must not see or edit those saved rows.
- A visitor who is not signed in must not open the shortlist.
- The login screens say "Sponsor sign in" and "Sponsor sign up" (`src/routes/login.tsx`, `src/routes/auth/signup.tsx`). That word still means one signed-in account. The shortlist key is that account's user id (auth.uid()), not a shared company list.

Hiding a Save button in the browser is not enough. Anyone who can call the database another way would still reach the rows. The database must refuse other people's rows: Row Level Security on the shortlist table must limit every read and change to the signed-in user's own rows.

## What the investor needs

- Save a property from the search results. Director decision (2026-11-30): the shortlist saves rows from the existing `sample_listings` table, because that is the table `/search` and `match_properties` rank and the only table with an embedding (see the inspection log).
- Remove a property from their own shortlist.
- Open a /saved page that requires sign-in.
- From a saved property, see More like this by reusing the existing match_properties similarity search with that property's stored embedding. Do not add a new embedding column or a new match function.

## Do not recreate

Leave these alone. They already exist in this repo:

- The TanStack Start app. Do not scaffold a new app.
- The existing listings tables recorded below: `property_listings` (sponsors' own listings) and `sample_listings` (the searchable demo listings). Do not rename either one and do not create a second listings table.
- pgvector and the existing embedding column (`sample_listings.embedding`). Do not enable pgvector again and do not add a second embedding column.
- The existing match_properties function, the `src/lib/property-search.ts` helper and the /search page. Reuse them. Do not write a second match function.
- .github/workflows/pr-ci.yml. Do not add a second continuous integration workflow and do not edit that file in this topic.
- The one Vercel Hobby project recorded in docs/vercel-hobby-setup.md. Do not create a new hosting project. Do not paste secrets, passwords, or .env lines into this brief.

## Topic split

- Topic 1 (this work): inspect the repo and build the shortlist on branch feature/saved-properties. Stop before the merge pull request for the shortlist.
- Topic 2: demo, open the pull request, wait for a green pr-ci check (`quality`) and a human review, merge, then confirm the same Production URL. No second host.
- Exception, recorded on purpose: the course checker reads main, so this brief alone reaches main through a docs-only pull request, reviewed and merged by the director. No shortlist route or control merges in topic 1. Amended 2026-11-30 (director decision): the reviewed `saved_properties` migration and `docs/saved-properties/data-model.md` also reach main through a director-merged pull request, for the same reason.

## Inspection log

Every path below was opened on 2026-11-30 on branch feature/saved-properties (from main at 8ee4173). "Not found" means the usual lesson path does not exist here, and the equivalent path is recorded instead.

| Area | Path I opened | What it already does (one sentence) | Decision |
| --- | --- | --- | --- |
| App shell or routes | `src/routes/__root.tsx` (plus `package.json`) | The TanStack Start root route wraps every page in the shared Header and Footer; other routes include `/login`, `/dashboard`, `/search` and `/api/properties/search`. | Extend, do not replace |
| Supabase server or browser client | `src/lib/supabase.server.ts` and `src/lib/supabase.client.ts` (`src/lib/supabase/server.ts` and `client.ts`: not found) | The server client acts as the signed-in user so RLS applies to every query; the browser client uses only the public anon settings. | Reuse |
| Listings table and row rules | `supabase/migrations/20250321000000_sponsors_properties_rls.sql` (notes: `docs/data-model/rls-policy-review.md`, `docs/data-model-and-rls-matrix.md`) | Table name: `property_listings`, with four owner-only policies (`owner_id = auth.uid()`), so an investor can read only listings they own. | Do not recreate this table |
| Searchable listings and pgvector | `supabase/migrations/20250315000000_enable_pgvector_properties.sql` | Table name: `sample_listings`; turns on pgvector and holds the only embedding column, readable by any signed-in user. | Do not recreate; the shortlist saves these rows |
| Search or match_properties | `supabase/migrations/20250315000001_match_properties_function.sql`, `src/routes/search.tsx`, `src/lib/property-search.ts` (`src/lib/search/vector-search.ts`: not found) | match_properties ranks `sample_listings` by cosine similarity to a query embedding, and the helper and /search page call it for signed-in users. | Reuse for More like this |
| CI workflow | `.github/workflows/pr-ci.yml` | Runs install, lint, typecheck, test and build (check name `quality`) on pull requests into main. | Do not add a second workflow |
| Hosting notes | `docs/vercel-hobby-setup.md` | One Hobby project and a Production URL already exist. | Same project; no secrets copied here |

## Planned pieces (requirements only — no code in this file)

- A later saved_properties table, keyed to the signed-in user id and pointing at a `sample_listings` row, with row rules so each investor sees and changes only their own rows.
- Save and remove controls on the existing /search results.
- A /saved route that requires sign-in.
- More like this that calls the existing similarity helper and match_properties.

## Out of scope for topic 1

- Merging the shortlist to main (that is topic 2).
- A new Vercel project.
- New secrets in git.
- Rewriting listings, embeddings, or pr-ci.yml.
- Save controls on the sponsor dashboard's `property_listings` cards (owner-only rows with no embedding).

## Check before commit

- I opened every path in the inspection log.
- No API keys, passwords, or environment-variable values are in this file.
- This commit adds this brief only.

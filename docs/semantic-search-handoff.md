# PREIshare semantic search: handoff

A five-minute summary of what shipped, what was left out on purpose, and what to build next.

Every fact here comes from four source docs: `docs/semantic-search-requirements.md` (the **brief**), `docs/embedding-data-model.md` (the **data model**), `docs/pgvector-setup-plan.md` (the **setup plan**), and `docs/semantic-search-verification.md` (the **verification report**). When a code path is named, it's the file those docs point to. PR numbers are in the fork `EthanJeppson/Forked-PREIShare-org-repo`.

## 1. Client story recap

PREIshare buyers describe what they want in everyday words, mixing lifestyle and investment goals, for example **"quiet cabin near water with good rental upside."** Keyword search only finds listings that use the same words. Our sample lakeside listing says "secluded retreat on the shoreline … strong vacation-rental history." It never says "cabin", "water", or "upside", so keyword search misses it, even though it's exactly what the buyer meant (brief, "Problem").

This tutorial shipped a small **semantic search** slice: listing text → a list of 384 numbers that stands for its meaning (an **embedding**) → stored in Supabase Postgres with pgvector → ranked by how close each listing's meaning is to the buyer's query → shown on a simple search page. It works on 11 made-up sample listings, not on sponsors' real listings.

**Did it solve the story?** Yes, on the sample set. For that exact query, the lakeside retreat ranks **#1 (similarity 0.849)**. A keyword search for the query's words finds **nothing** if all words must match. If any word may match, it finds the retreat and a ski chalet **tied** on the single word "rental" (verification report, "Keyword-trap check").

## 2. Stakeholder goals and deliverables

| Stakeholder goal (brief) | What we delivered | Where to look |
| --- | --- | --- |
| Search by meaning, not only exact words | Embeddings with `gte-small` for listings and queries | `src/lib/embeddings/types.ts`, `src/lib/embeddings/generate.ts`, `supabase/functions/embed/index.ts` |
| Store meaning next to listing data | pgvector enabled; new `public.sample_listings` table with `embedding vector(384)` and `embedding_model`; signed-in users can read only | `supabase/migrations/20250315000000_enable_pgvector_properties.sql` |
| Rank listings for a buyer's query | `public.match_properties` SQL function plus a TypeScript helper | `supabase/migrations/20250315000001_match_properties_function.sql`, `src/lib/property-search.ts` |
| Something a stakeholder can try | `POST /api/properties/search` and a `/search` page (signed in) | `src/routes/api/properties/search.ts`, `src/routes/search.tsx` |
| A demo set that proves the point | 11 made-up listings with roles A–D from the brief, plus contrasts and keyword traps; a re-runnable seed | `data/sample-properties.json`, `scripts/seed-property-embeddings.ts` |
| Proof it works, recorded honestly | Data checks, queries 1–5, keyword trap, edge cases, refine cycles, traceability | `docs/semantic-search-verification.md` |
| Shared understanding for beginners | Learner notes on embeddings and vector ranking | `docs/embeddings-learner-notes.md`, `docs/vector-search-learner-notes.md` |

## 3. Architectural decisions (as built)

- **What text is embedded:** for listings, exactly `{title}`, a blank line, then `{description}`, used as stored. City, price, and ids are never embedded. A buyer's **query is embedded on its own**, with the same model (data model, "What text is embedded").
- **Model and dimensions:** `gte-small`, **384** numbers, requested with mean pooling and normalization. Every row stores `embedding_model = 'gte-small'`, so a mixed model can be caught. Changing the model means re-embedding every listing (data model).
- **Distance and similarity:** **cosine**. `match_properties` sorts by pgvector's `<=>` cosine **distance**, smallest first, and returns **similarity = 1 − distance**, where **higher is better** (setup plan, "Similarity approach").
- **Top-K:** the page and helper ask for **5**. The SQL function and helper clamp any request to **1–20**. Ties are broken by id, so the same query gives the same order.
- **Where embeddings are created:** **not in the database.** App server code (`generate.ts`) calls a Supabase Edge Function named `embed`, which runs `gte-small` on Supabase's built-in AI. There is no outside provider or provider API key. It uses the existing `SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- **Seed / backfill path:** `node --env-file=.env.local scripts/seed-property-embeddings.ts` embeds every listing in `data/sample-properties.json`. It stops if any vector isn't 384 numbers, then writes one upsert SQL file that is **pasted into the Supabase SQL Editor**. Re-running updates rows by fixed id and never duplicates them. No service-role key is used anywhere.
  - The data model and setup plan still list "who writes seed rows" as an open question. It was decided as the setup plan's option (a) in the seed step (PR #70).
- **Access:** `sample_listings` is readable only by signed-in users (RLS plus grants). `match_properties` is `SECURITY INVOKER`, so it obeys that. The API returns 401 when signed out, and `/search` redirects to `/login`. Sponsors' `property_listings` is untouched.
- **Index:** none. With 11 rows, comparing against every row is instant and always exact (setup plan, "Index recommendation").

## 4. In scope vs out of scope (this tutorial)

**In scope (done for the demo slice)**

- 11 made-up sample listings, each with a stored 384-number embedding
- One search path: `match_properties` SQL, the TypeScript helper, the API route, and the `/search` page
- A re-runnable seed (generated SQL, applied by hand)
- Verification of the brief's queries 1–5, a keyword trap, and edge cases (verification report)

**Out of scope (not claimed as done)** (brief, "Out of scope"; verification report, "Remaining limitations")

- Searching sponsors' real `property_listings`, or changing their RLS
- Filters (price, beds, location, type), maps, saved searches, alerts, pagination
- Hybrid keyword + vector ranking, personalization, or business-rule boosts
- Automatic re-embedding when a listing is created or edited
- A minimum-score cut-off for "no good match"
- Production embedding operations: quotas, rate limits, queues, batch jobs
- Automated tests or CI. The repo has no test script and no `.github/` folder; the only PR checks are Vercel's.

## 5. Demo limitations (honest)

- **Tiny data:** with 11 listings, one wording change can reorder results. During verification, one data fix changed two queries (verification report, "Refine cycle").
- **Compressed scores:** `gte-small` similarities fall in about 0.76–0.94, so small gaps decide ranks. Read the **order**, not the raw number.
- **General listings get pulled in:**
  - The family house appears in the top 3 for both lake queries.
  - The nightclub loft, with its "lake views", appears for the lake queries, the short query "lake", and even nonsense.
  - The "driving school" trap is #2 for the family query.
- **Nonsense still returns results:** "zxqv blorp fnord" returns a full list, with #1 at 0.765. There's no "nothing matched" state yet.
- **Depends on setup:** the `embed` Edge Function must be deployed, and `SUPABASE_URL` plus `VITE_SUPABASE_ANON_KEY` must be set. Without them, seeding and search fail with `PROVIDER_ERROR` or `MISSING_API_KEY` (the page shows "Search is unavailable").
- **Not production-tested:** everything was verified on a local dev server and the director's free Supabase project. The Vercel deployment wasn't tested.
- **Basic explanation of results:** the page shows rank, similarity, city, price, and a 160-character snippet. There's no "why this matched".
- **No navigation link to `/search`,** and the header still shows "Mock data" / "Investor (demo)".

## 6. How to re-run the demo (checklist)

1. **Migrations:** in Supabase → SQL Editor, run `20250315000000_enable_pgvector_properties.sql`, then `20250315000001_match_properties_function.sql`. Both are safe to re-run.
2. **Embedding function:** Supabase → Edge Functions → deploy `supabase/functions/embed/index.ts` with the name exactly `embed`.
   - Leave **Verify JWT** on for a legacy `eyJ…` anon key, or turn it off for an `sb_publishable_…` key.
   - Check: run the one-line `node --env-file=.env.local -e …` command in `generate.ts`'s header. It should print `true 384 true`.
3. **Env vars** (names only, in `.env.local`): `SUPABASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
4. **Seed:** run `node --env-file=.env.local scripts/seed-property-embeddings.ts`, paste the printed SQL file into the SQL Editor, and expect `listings 11, embeddings 11, dims 384`.
5. **App:** run `npm run dev`, sign in, open `http://localhost:3000/search`, and click the three "Try:" buttons.
6. **Compare** with the verification report: query 1 → retreat #1 at 0.849; query 2 → family house #1 at 0.866; query 3 → downtown condo #1 at 0.907.

## 7. Next actions for later Sprint 5 work

Each item is written so someone can start it without asking what it means.

1. **Test on production.** Set `SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel (Production). Redeploy. Run the three "Try:" queries on the production URL and add the results to the verification report. Record whether `embed` has Verify JWT on.
2. **Add filters to vector search.** Add optional `max_price` and `city` parameters to a new version of `match_properties` (a new migration), applied as `where` clauses before the order by distance. Pass them through the API body and add two inputs on `/search`. Re-run queries 1–5 with no filters to confirm nothing changed. Beds and property type would need new columns first: update the data model, then the migration.
3. **Try hybrid search.** Add a full-text search column and index on `sample_listings`, then a new function that blends the text rank with similarity using a written-down weight (for example 0.8 × similarity + 0.2 × text rank). Pass/fail: query 1 must still rank the retreat #1, and the "driving school" and "lake views" traps must not rise.
4. **Re-embed on update (if sponsor listings become searchable).** First make the product and RLS decision (section 8). Then:
   - Add embedding columns for those listings.
   - Call `generatePropertyEmbedding` from `createListing` / `updateListing` in `src/server/listings.ts` whenever the title or description changes.
   - Write a backfill that only touches rows with an empty embedding or an `embedding_model` other than `gte-small`.
5. **Grow the evaluation set.**
   - Grow the sample set to about 25–30 listings with more look-alikes (two lake listings, two family houses).
   - Write the expected top-3 for each brief query, plus the trap queries from the verification report, into a fixed list (proposed file: `data/search-eval-queries.json`).
   - Turn the scratch query tool into a committed script that prints pass/fail. Adding a script needs director approval.
6. **Decide on a "no good match" threshold.** Using the larger set, compare nonsense-query scores with real queries' #3 scores. Add a minimum similarity only if the gap is wide. Today it's about 0.03, too thin (verification report, refine cycle 2).
7. **CI considerations.** Propose a GitHub Actions workflow that runs `npm run typecheck` and `npm run build` on every PR. Unit tests for the pure helpers (`buildEmbeddingText`, `assertEmbeddingDimension`, match-count clamping) need a test runner, which needs approval. Keep live embedding calls and seeding **out** of CI: they need the real project and use its quota.
8. **Observability.** In `src/routes/api/properties/search.ts`, log the error code, how long the search took, and the top similarity for each request. Leave out the query text unless a privacy decision allows it. That makes bad rankings and slow embeds easy to spot later.
9. **Small product fixes.**
   - Add a `/search` link to the header or dashboard.
   - Replace the "Mock data" and "Investor (demo)" header labels.
   - Update the data model and setup plan to record that seed writes go through generated SQL (option (a)).

## 8. Open questions for mentor / next owner

- **Sponsor listings:** should sponsors' real `property_listings` ever be searchable by buyers? That reverses a documented non-goal and needs a new RLS design.
- **Model lock-in:** is `gte-small` (384) the long-term model, or do we accept a full re-embed later to move to a larger model?
- **Edge Function exposure:** if `embed` runs with Verify JWT off, anyone with its address can use our free quota. Do we add a check inside the function or rate limiting?
- **Automated seeding:** should a future backfill job be allowed a service-role key (local-only, with a written reason), or do we keep "generate SQL, paste by hand"?
- **Next demo:** which filters matter most (price, city, beds, type)?
- **Testing:** may we add a test runner and a CI workflow to this repo?

## 9. Sources used for this handoff

- `docs/semantic-search-requirements.md`
- `docs/embedding-data-model.md`
- `docs/pgvector-setup-plan.md`
- `docs/semantic-search-verification.md`

Code paths in sections 2, 3, and 6 are the files those docs name. Related PRs in the fork: #63–#73.

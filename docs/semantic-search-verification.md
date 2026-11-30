# Semantic search verification report (PREIshare)

Every result below was actually run. Where a check was run by the director in their browser or Supabase project, it says **director-reported**. Where the coding agent ran it locally, it says **agent-run**. Anything not run is marked **NOT RUN**. Scores are cosine **similarity** (1 − distance), where higher means closer in meaning. `gte-small` scores bunch together (about 0.76–0.94 here), so the **order** matters more than the raw number.

Listing ids below are the last two digits of the fixed sample ids (`5eed0000-…-0000000000NN`) in `data/sample-properties.json`. The brief's roles: `01` = A (lakeside retreat), `02` = B (family house), `03` = C (downtown condo), `04` = D (farmland).

## Scope checked

- Requirements source: `docs/semantic-search-requirements.md`
- UI: `src/routes/search.tsx`
- API: `src/routes/api/properties/search.ts`
- Search helper: `src/lib/property-search.ts` (embeds the query via `src/lib/embeddings/generate.ts`, then calls `public.match_properties`)
- SQL: `supabase/migrations/20250315000000_enable_pgvector_properties.sql`, `supabase/migrations/20250315000001_match_properties_function.sql`
- Seed inputs: `data/sample-properties.json`, `scripts/seed-property-embeddings.ts`
- Embedding function: `supabase/functions/embed/index.ts`, deployed as `embed`

## Environment

- **Date tested:** 2026-11-30.
- **Supabase project:** the director's own project, a free plan. The project ref is deliberately not recorded here.
- **App run method:** local dev server (`npm run dev`, `http://localhost:3000`), signed in as a test account, for the UI checks. SQL checks ran in the Supabase SQL Editor. The agent's signed-out checks used a local dev server on port 3100.
- **Embedding model and dimension:** `gte-small`, via Supabase's built-in AI in the `embed` Edge Function, with mean pooling and normalization. **384** numbers per vector (`EMBEDDING_DIMENSIONS`, and `extensions.vector(384)` in the database).
- **Not tested:** the production Vercel deployment.

## Data checks

| Check | Result | Notes |
| --- | --- | --- |
| Sample properties present | PASS | **Row count: 11.** Director-reported, SQL Editor. |
| Embeddings non-null for all samples | PASS | **Null count: 0.** 11 embeddings; `vector_dims` min and max are both 384; 0 rows from a model other than `gte-small`. Director-reported. |
| Seed script re-runnable without breaking search | PASS | The seed was re-run after tuning, going from 9 to 11 listings. The upsert by fixed id left 11 rows with no duplicates (`listings 11, embeddings 11, dims 384`), and every search below ran on that re-seeded data. Director-reported. |

## Query results (semantic)

Queries 1–5 come from the brief. "SQL" means the run of `match_properties` in the SQL Editor using real query embeddings (after the refine cycle). "UI" means `/search` while signed in. Both are director-reported.

| # | Query | Top 3 results (id, similarity) | Sensible neighbors? | Notes |
| --- | --- | --- | --- | --- |
| 1 | quiet cabin near water with good rental upside | `01` 0.849, `02` 0.826, `07` 0.824 (SQL and UI identical) | YES | The retreat leads while sharing only "rental" with the query. The family house at #2 is the weakest neighbor (see limitations). |
| 2 | family-friendly home close to good schools | `02` 0.866, `06` 0.801, `08` 0.795 (SQL and UI identical) | YES | `02` never says "family-friendly" or "schools". `06`, the "driving school" keyword trap, is #2 but 0.065 behind. |
| 3 | downtown condo walkable to restaurants | `03` 0.907, `05` 0.824, `06` 0.800 (SQL and UI identical) | YES | `03` never says "walkable" or "restaurants". The other two are city listings, which makes sense. |
| 4 | lake house I can rent out on weekends | `01` 0.857, `02` 0.841, `05` 0.837 (SQL) | YES | Same winner as query 1, so the paraphrase is consistent. |
| 5 (control) | large acreage for growing crops | `04` 0.875, `10` 0.838, `11` 0.837 (SQL) | YES | Farmland is #1 and only land listings follow. A, B, and C are out of the top 3. |
| 6 | lake (very short) | `01` 0.868, `05` 0.830, `02` 0.793 (UI) | YES | Stable. The loft is #2 because of its "lake views". |

## Keyword-trap check

- **Trap query (main):** query 1, "quiet cabin near water with good rental upside". By the brief's rule, listing `01` contains none of "cabin", "water", or "upside".
- **Keyword baseline (SQL Editor, director-reported):** a scan of title and description for the query's key words (quiet, cabin, water, rental, upside) matched only **two** listings, each on **one** word, "rental": `01` and `07` (the ski chalet). No listing contains all the words, so an all-words keyword search returns **nothing**. An any-word search returns `01` and `07` **tied**, unable to tell the lakeside retreat from a ski chalet.
- **Expected kind of property:** a quiet place by the water with rental income (`01`).
- **Actual top results (semantic):** `01` #1 (0.849), ahead of the chalet `07` (#3, 0.824).
- **Extra paraphrase (UI, director-reported):** "peaceful getaway by a lake that earns money from short stays" gave `01` 0.878, `05` 0.811, `07` 0.809. It shares only "lake" with `01`'s text.
- **Did semantic search beat exact-keyword matching?** YES
- **Evidence:** for query 1, keyword search either finds nothing (all words) or ties the retreat with a ski chalet on the single word "rental" (any word). Semantic search ranks the retreat first.

## Safety / edge cases

| Case | Expected | Actual | PASS / FAIL |
| --- | --- | --- | --- |
| Empty query (UI) | Clear error or empty list, no crash | Message "Type a description of the property you want." The page sends no request for a blank box. Director-reported. | PASS |
| Empty or whitespace query (API) | 4xx, not a success list | `400 EMPTY_QUERY` for `"   "` and for a missing `query`. Agent-run, local dev, signed out. | PASS |
| Nonsense tokens: "zxqv blorp fnord" | Low similarity or empty, no crash | No crash. Returned `05` 0.765, `01` 0.761, `08` 0.760, scores noticeably below real queries' #1 (0.849–0.907) but still a full list. Director-reported. | PASS (no crash), with a limitation: there's no "no good match" cut-off |
| Very short query: "lake" | Stable response | `01` 0.868, `05` 0.830, `02` 0.793. Director-reported. | PASS |
| Too long (501 characters, API) | 4xx | `400 QUERY_TOO_LONG`. Agent-run. | PASS |
| Invalid JSON / GET (API) | 4xx | `400 BAD_REQUEST` / `405 METHOD_NOT_ALLOWED`. Agent-run. | PASS |
| Signed out | Sent to sign in | `GET /search` redirects (307) to `/login`. Signed-out `POST` returns `401 UNAUTHENTICATED`. Agent-run, local dev. | PASS |

## Refine cycle (required)

**Cycle 1: a real failure, fixed (2026-11-30, PR #71, commit `698a7fc`)**

- **Failing or weak example:** the first real run of the brief's queries, on 9 listings.
  - **Query 5,** "large acreage for growing crops", returned `04`, `09`, **`02`**. The family house in the top 3 **fails** the control rule.
  - **Query 1** passed only weakly: the family house `02` was **#1** (0.851), just ahead of the retreat `01` (0.849).
- **Suspected layer:** seed data. Embedding text, SQL distance and order, the helper, and the UI were ruled out.
  - The house title and description contained "quiet", which is also in query 1.
  - With only 9 listings, the control query had too few land listings to fill the top 3, so the house's "big fenced yard" ranked third.
  - The SQL order was already proven separately: a listing searched with its own vector came back at 1.000, best-first.
- **Change made (files touched):** `data/sample-properties.json` only.
  - Removed "quiet" from `02`.
  - Added two land listings that aren't cropland: `10`, hunting acreage, and `11`, a vacant commercial lot. These were checked to contain none of the query words; "cabin" was removed from `10`'s first draft for that reason.
  - Re-seeded.
- **Re-test result:**
  - All 5 brief queries pass.
  - Query 5 now returns `04`, `10`, `11`.
  - Query 1 now has `01` #1 at 0.849 against 0.826 for the runner-up.
  - Queries 2 and 3 were unaffected.
- **Keep or revert decision:** **keep.** It's a general data fix, not a query-specific hack, and it improved two queries without hurting the other three.

**Cycle 2: a tweak considered and rejected (this report)**

- **Weak example:** nonsense "zxqv blorp fnord" still returns a full top 5 (#1 at 0.765).
- **Suspected layer:** search behavior by design. `match_properties` always returns the top-K, with no minimum score.
- **Change considered:** hide results below a minimum similarity, around 0.78.
- **Decision: rejected for now.** Real queries' #3 results sit at about 0.795–0.80, only about 0.03 above the nonsense #1. A threshold that hides nonsense would start hiding legitimate results on an 11-listing set. The brief already lists "minimum match score" as an open question. Re-evaluate with a larger sample set.
- **Re-test result:** no change made, so nothing to re-test.

## Requirements traceability

Success criteria copied from `docs/semantic-search-requirements.md`.

| Requirement / success criterion | Met? | Evidence |
| --- | --- | --- |
| The sample set meets every rule in "Sample set" | YES | 11 made-up listings, including A–D. A–C avoid their banned words in title and description, checked by the agent with a one-off script in PRs #70 and #71. |
| Every sample listing has a stored embedding; the counts match | YES | 11 listings, 11 embeddings, 0 nulls, 384 dims. |
| A natural-language query returns a best-to-worst list with a visible score or rank on every result | YES | `/search` shows `#rank` and `Similarity` on every card in server order. The UI's queries 1–3 match the SQL Editor's order and scores exactly. |
| Queries 1–5 each meet their pass/fail check | YES | After the refine cycle: Q1 `01` #1 (`04` not #1), Q2 `02` #1, Q3 `03` #1, Q4 `01` #1, Q5 `04` #1 with A–C absent from the top 3. The first run failed Q5 (see Refine cycle). |
| For query 1, plain keyword search does not return listing A, while semantic search does; the demo shows both | PARTIAL | All-words keyword search returns nothing, and semantic search returns `01` #1, shown side by side in this report. An **any-word** keyword search does return `01`, but only through "rental", tied with the ski chalet. That's evidence keyword search can't rank it, but strictly it "returns" A. |
| The same query twice on unchanged data returns the same top 3 in the same order | YES | Query 1 run in the SQL Editor and again on `/search`: identical top 3 and scores. The same holds for queries 2 and 3. |
| An empty or whitespace query shows a clear message and runs no search | YES | UI message with no request sent. The API also rejects it with 400. |
| A signed-out visitor who opens the search page is sent to `/login` | YES | 307 redirect to `/login` (agent-run, local dev). The page is `/search`, guarded like `/dashboard`. |
| Search never shows a row from sponsors' `property_listings` | YES | By design and code review: `match_properties` reads only `public.sample_listings`, and every result id in this report is a `5eed…` sample id. No live attempt to find a sponsor row was made. |
| No secret key in the browser bundle, network requests, git, or screenshots | PARTIAL | The build's browser bundle has no server client, `SUPABASE_URL`, or `match_properties` (agent scan, PR #72), and the new files' secret scans are clean. The browser only POSTs `{ query }` to `/api/properties/search`. **NOT RUN:** a DevTools Network-tab inspection. |
| A beginner can say why keyword search fails and semantic succeeds for query 1 | YES | `docs/embeddings-learner-notes.md` (60-second explanation) and the keyword-trap section above. |

## Remaining limitations (honest handoff)

**What this tutorial slice does not do yet:**
- It searches only the 11 made-up sample listings, never sponsors' real `property_listings`.
- There are no filters (price, location, type), maps, saved searches, or pagination. Top-K is fixed at 5 by the page (the API allows up to 20).
- Embeddings are not generated automatically when listings change. Seeding is a manual "run script, paste SQL" step, deliberately with no service-role key.
- There's no "no good match" threshold.
- There are no automated tests in the repo (no test script). Every check here was run by hand.
- The production Vercel deployment hasn't been tested, and its env vars and the `embed` function were not checked from production.
- There's no link to `/search` from the header or dashboard, and the header still shows "Mock data" / "Investor (demo)".

**Known ranking weaknesses on the sample set:**
- `gte-small` scores are compressed (about 0.76–0.94), so small gaps decide ranks.
- General listings pull in unrelated queries. The family house `02` appears in the top 3 for both lake queries (1 and 4). The nightclub loft `05`, with its "lake views", appears for the lake queries, the short "lake" query, and even nonsense.
- Keyword traps still place second: `06` ("driving school") is #2 for query 2.
- Nonsense input returns confident-looking results, at about 0.76 for #1.
- 11 listings is a tiny set, so one wording change can reorder results.

**Follow-ups for the next topic:**
- A larger, more varied sample set, then re-run queries 1–5 and this report's trap queries.
- Decide on a minimum-similarity threshold once there's more data.
- Test on production, and record whether the `embed` function's **Verify JWT** setting is on.
- Add a `/search` link to the navigation.
- Decide whether sponsor listings should ever become searchable. That needs a product and RLS decision.
- Add an automated test path if the course allows one.

## Sign-off

- **Verified by:** the director (repo owner) ran the browser and Supabase checks; the coding agent ran the local API checks and drafted this report from those results.
- **Ready to demo to a stakeholder?** YES, locally (`npm run dev`, signed in, with the 11 seeded listings).
- **Blockers before demo:** none for a local demo. Before a production demo: test the Vercel deployment and its env vars, and confirm the `embed` function is reachable from production.

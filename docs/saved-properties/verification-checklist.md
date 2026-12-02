# Saved Properties verification checklist

How to check the private shortlist before topic 2 merges it. Results are labelled **agent-run** (run by the coding agent on a local checkout) or **director-reported** (run by the director against the real app or Supabase project). Anything not yet run says **NOT RUN**.

Related: [feature-brief.md](feature-brief.md) (actor and do-not-recreate list), [data-model.md](data-model.md) (table and policies).

## 1. Run the checks that already exist

From the project folder (the one that contains `package.json`):

```bash
npm run typecheck
npm run test
```

- These are the `typecheck` (`tsc --noEmit`) and `test` (`node --test "src/**/*.test.ts"`) scripts in `package.json`. `.github/workflows/pr-ci.yml` (check name `quality`) already runs them on every pull request into main, together with lint and build.
- Do not add a second GitHub Actions workflow, do not add a file under `.github/workflows`, and do not edit `pr-ci.yml`.
- The automated ownership cases are in `src/server/saved-properties.test.ts`. That file imports the real `savedRowBelongsToUser` from `src/server/saved-properties.ts` and checks four things:
  - the same id → `true`
  - a different investor → `false`
  - a missing signed-in id (`null`, `undefined`, `''`) → `false`
  - a missing row id → `false`
  - It also checks that ids must match exactly.
- Result (agent-run, 2026-11-30): typecheck passed. Tests passed 14/14, including 6 for the helper. When the helper was temporarily changed to always return `true`, 2 of those tests failed, so they do catch a broken ownership rule. The change was reverted.

## 2. Two-investor thought experiment (Row Level Security is the lock)

1. Investor A signs in and saves a listing. The new `saved_properties` row has `user_id` = A's id, the value `auth.uid()` returns for A's requests. The server wrote it from A's session, never from the browser.
2. Investor B signs in and opens `/saved`. `listSavedProperties` filters by B's session id, and the `saved_properties_select_own` policy only returns rows where `user_id = auth.uid()`, which is B. A's row is not in B's list.
3. B calls `removeSavedProperty` with A's property id. The server looks only for B's own row, finds none, and deletes nothing. If B skipped the app and called Supabase directly with B's token, `saved_properties_delete_own` would match no rows.
4. B tries to insert a row with A's `user_id`. The server ignores and refuses a browser-sent user id, and `saved_properties_insert_own` (`with check user_id = auth.uid()`) rejects the row.

Hiding a Save or Remove button in the browser is **not** the protection: anyone can call the server or Supabase directly. Row Level Security is the lock. `savedRowBelongsToUser` and the server's `user_id` filters must agree with it, but they don't replace it.

- Live two-account test (two real investor sign-ins against the PREIshare project): **NOT RUN**.
  - Update (2026-12-01): investor B signed in on the Production URL and did not see A's saved listings (director-reported). See `production-verification.md`, "Investor B privacy check". That covers step 2 through the app only.
  - Update (2026-12-02): the direct database test now exists as `privacy-test.sql` in this folder and was run on the PREIshare project in the Supabase SQL Editor: PASS on all 7 checks (director-reported). Acting as B, the database returned, changed and deleted none of A's rows, and rejected a row claiming A's `user_id`. That covers steps 2–4 at the database. See `production-verification.md`, "Follow-up check: direct database privacy test".

## 3. /saved sign-in gate

1. Sign out, then open `/saved` (`src/routes/saved.tsx`).
2. Expected: the app's existing behaviour for signed-out visitors, a redirect to `/login`. It comes from the same `getUser()` check in `beforeLoad` that `/dashboard` and `/search` use, and runs before the loader asks for any shortlist data.
3. A signed-out visitor sees no shortlist rows. No new sign-in system is needed or allowed for this check.

- Result: **NOT RUN** (needs a browser; director-reported when done).

## 4. Save and remove through the shared button

The only Save/Remove control is `src/components/listings/SavePropertyButton.tsx`. Do not build a second button.

| Where | Expected | Result |
| --- | --- | --- |
| Search results (`/search`, rendered by `src/components/search/SearchResults.tsx`) | Each hit has its own button. Save adds that listing for the signed-in investor only, and the label changes to "Saved — Remove" only after the server confirms. Remove deletes only that investor's row. A listing already on the shortlist starts as "Saved — Remove". A failure keeps the old label and shows a plain sentence. | **NOT RUN** |
| Saving twice (double click or a second visit) | Still one row, with no error. | **NOT RUN** |
| Listing cards (`src/components/listings/ListingCard.tsx`) | **Not applicable in this repo.** Listing cards show sponsors' own `property_listings`, and the feature brief keeps them out of scope. The shortlist saves `sample_listings` rows (director decision, 2026-11-30). The button is not on listing cards. | n/a |

## 5. More Like This

- `src/components/saved/MoreLikeThis.tsx` reuses the existing similarity helper: `searchPropertiesByText` in `src/lib/property-search.ts`, which calls the existing `match_properties`. A thin server wrapper in that file only forwards to it.
- It drops the saved listing itself, shows at most 3 listings, and shows "No similar listings yet." when nothing is left.
- It adds no second embedding column, no new pgvector migration, no new match function and no recreated listings table. It never reads `saved_properties` to see what other investors saved.
- On `/saved`, each saved row shows a More like this list. Result: **NOT RUN** (needs a browser and seeded `sample_listings`).

## 6. Secrets

- The test and this checklist contain no service role key, anon key, password, project ref or live project URL. The test uses made-up ids.
- `SUPABASE_SERVICE_ROLE_KEY` is read by no code.

## Known gaps

- No automated test covers the server functions, RLS or the pages. Those rely on the manual checks above.
- Nothing in CI runs against Supabase.
- On `/saved` there is no Remove button yet, and clicking Saved in the dashboard sidebar leaves the dashboard frame.
  - Update: addressed on branch `feature/saved-ui-gaps` (Remove on `/saved`, `/saved` and `/search` inside the dashboard frame with Sign out, Search in the menu). Still open until checked on the Production URL.
  - Update (2026-12-01): merged as pull request #121 and checked on the Production URL (director-reported PASS). See `production-verification.md`, "Follow-up check".

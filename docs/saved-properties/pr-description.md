# Pull request proposal: Saved Properties shortlist

## Proposal identity

This document is the proposal to merge the branch `feature/saved-properties` into `main`.
It is not a second copy of the PREIshare app, not a new repository, and not a new hosting project.
It does not replace `docs/onboarding/pr-description.md`. That Sprint 1 file stays as it is.

Status, stated truthfully: this branch was already merged into `main` through pull request #114 on 2026-11-30, before this file was written. This file records the proposal text after the fact. It does not open, approve or merge anything. **Not verified on the Production URL**: the Production check in `docs/saved-properties/delivery-plan.md` (stage 6) has not been run.

The order this proposal follows is in `docs/saved-properties/delivery-plan.md`: sponsor demo, one pull request, the existing `quality` check green, human review, merge, then the same Production URL.

## User-visible change

A signed-in investor can:

- Keep a private shortlist of properties, open it at `/saved`, and see similar listings next to each saved one (`docs/saved-properties/delivery-plan.md`, `docs/saved-properties/demo-script.md`).
- Save and remove a property with one button on each search result. It reads "Save", then "Saving…", then "Saved — Remove", and "Removing…" while removing (`src/components/listings/SavePropertyButton.tsx`, used in `src/components/search/SearchResults.tsx`). The sponsor listing card, `src/components/listings/ListingCard.tsx`, has **no** Save button. The feature brief keeps those cards out of scope.
- Open `/saved`, titled "Saved properties" with "Only you can see this list." A visitor who is not signed in is sent to `/login` (`src/routes/saved.tsx`).
- Reach it from **Saved** in the existing dashboard menu, which links to `/saved` (`src/components/layout/navConfig.ts`).
- See **More like this** under each saved property. It reuses the existing similarity search (`searchPropertiesByText` in `src/lib/property-search.ts`) and adds no new match function (`src/components/saved/MoreLikeThis.tsx`).

This proposal does not add a new app, a new `properties` table, a second listings table, a second embedding column, a second CI workflow, or a new Vercel project (`docs/saved-properties/delivery-plan.md`, "Forbidden in this delivery").

## Privacy risk

The risk: one investor could read or change another investor's saved rows. Every investor uses the same app and the same `saved_properties` table, so the only thing keeping lists apart is a per-row rule.

- The database rule (Row Level Security) allows each signed-in user only rows where `user_id` is their own id, for reading, adding, changing and removing. Signed-out visitors get nothing (`supabase/migrations/20260415000000_saved_properties.sql`).
- The server reads who you are from the sign-in, never from the browser. It filters by that user, and it refuses a user id sent by the browser (`src/server/saved-properties.ts`).
- Hiding a button is not the protection.

This names the risk. It does not declare the app safe to merge. The live two-account test against the database is still **NOT RUN** (`docs/saved-properties/verification-checklist.md`, section 2).

Rehearsal evidence (`docs/saved-properties/demo-rehearsal.md`, Privacy note): "investor-b did not see investor-a's saved properties." The log also says it did not note whether investor-b's list was empty or held investor-b's own saves, and calls this "one local check in the browser, not a full proof of the database rule."

## How to demo

Follow `docs/saved-properties/demo-script.md`. These steps are copied from that file.

1. While signed out, open `/saved`. You are sent to the "Log in" page. Sign in as Investor A.
2. Open the search page, run a search, and click **Save** on one result card. Then click **Save** on a second result card.
3. In the dashboard menu, click **Saved**. The address ends in `/saved`, and the page shows "Saved properties" with both saved properties.
4. Under a saved property, point at **More like this**. Wait if it says "Looking for similar listings…".
5. Go back to search, run the same search, and click **Saved — Remove** on one saved result. Open **Saved** again.
6. On the dashboard, click **Sign out**. Sign in as Investor B and open **Saved**. Investor A's properties must not appear.

Remove happens from search, because `/saved` has no Remove button yet (`docs/saved-properties/demo-script.md`).

Rehearsal result, from `docs/saved-properties/demo-rehearsal.md` only (local development server, `http://localhost:3000`):

| Script step | Recorded result |
| --- | --- |
| 1. Sign in as Investor A | not observed (words on screen not recorded) |
| 2. Save from a result card | not observed (only "yes" recorded) |
| 3. Same control on another result | not observed (only "yes" recorded) |
| 4. Open Saved | not observed on the first pass. Second look: "Saved properties" with one saved row |
| 5. More like this | **failed** on the first try (nothing shown). Second try, no code change: worked, with the heading and three similar listings |
| 6. Remove one | not observed (only "yes" recorded) |
| 7. Investor B | worked: investor-b did not see investor-a's saves |
| Signed-out visit to `/saved` | investor-a's list was not shown. Where the app sent the visitor: not observed |

## Checks that must be green before merge

Source: `.github/workflows/pr-ci.yml`. Do not edit that file. Do not add a workflow.

Job name copied from that file: `quality`

These existing steps, spelled as in that file, must all pass:

- install: step "Install dependencies" (`npm ci`)
- typecheck: step "Typecheck" (`npm run typecheck`)
- build: step "Build" (`npm run build`)
- lint: step "Lint" (`npm run lint`)
- test: step "Test" (`npm run test`), which includes the ownership tests in `src/server/saved-properties.test.ts`

GitHub shows them as one check named `quality`. A green check means those automated steps passed. It is not human approval. It is not Production proof.

## Limits

- An AI review may advise only. It must not approve, merge, or declare PREIshare safe. A named human approves and merges (`docs/ci/ai-pr-review-prompts.md`, "Human merge authority").
- No example findings from `docs/ci/ai-pr-review-prompts.md` are pasted here. Nothing in this file is an AI finding about this branch.
- Passing automatic checks are not permission to merge (`docs/ci/ai-pr-review-prompts.md`).
- No passwords, service-role keys, or connection strings belong in this note, and none are in it.

## Claim check

| Claim | Evidence file on this branch | Matches? |
| --- | --- | --- |
| Investor can open a signed-in `/saved` page; signed-out visitors go to `/login` | `src/routes/saved.tsx` | yes |
| Save and remove appear on search results | `src/components/search/SearchResults.tsx`, `src/components/listings/SavePropertyButton.tsx` | yes |
| Save and remove appear on property cards | `src/components/listings/ListingCard.tsx` | no: not in branch. The card has no Save button. |
| Saved is in the existing menu and links to `/saved` | `src/components/layout/navConfig.ts` | yes |
| More like this reuses the existing similarity search | `src/components/saved/MoreLikeThis.tsx` | yes |
| Shortlist is private to the signed-in investor (database rule) | `supabase/migrations/20260415000000_saved_properties.sql`, `src/server/saved-properties.ts` | yes, by design. Live two-account database test NOT RUN (`docs/saved-properties/verification-checklist.md`) |
| Rehearsal result above | `docs/saved-properties/demo-rehearsal.md` | yes, copied, including the first-try miss and the "not observed" steps |
| Required checks are install, typecheck, build, lint, test in job `quality` | `.github/workflows/pr-ci.yml` | yes |
| AI may advise only | `docs/ci/ai-pr-review-prompts.md` | yes |
| Already merged through #114 | git history of `main` (merge commit for #114) | yes. Not a Production claim. |
| Works on the Production URL | none | not in branch. Not verified. |

## Out of scope

This file does not open the pull request, merge it, or prove the Production URL.

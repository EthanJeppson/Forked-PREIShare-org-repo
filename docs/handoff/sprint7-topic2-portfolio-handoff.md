# Saved Properties portfolio handoff (Sprint 7, topic 2)

Who this is for: the **PREIshare sponsor** (plain language, first three sections) and a **future hiring manager** (proof, the sections after that). Written 2026-12-01.

## What an investor can do on Monday

- A signed-in investor can search the sample listings and click **Save** on any result. The button then reads "Saved — Remove".
- They can take a property off their list again with the same button on the search page. It goes back to "Save".
- They can click **Saved** in the dashboard menu to open their own private list at `/saved`, titled "Saved properties", with the line "Only you can see this list."
- Under each saved property they see **More like this**: up to three similar listings, found by the same search the app already had.
- All of this is on the live site at https://forked-prei-share-org-repo-coral.vercel.app/. That's the same free Vercel project the app has used since Sprint 1 (`docs/vercel-hobby-setup.md`), and it was checked there on 2026-12-01. A temporary preview link, a copy running on someone's own computer, or a "not found" page would not count as proof, and none was used.
- Two things are still a bit clumsy: Remove works from the search page, not from the Saved page, and signing out is only on the dashboard.

## Privacy a sponsor can repeat

**Each investor's saved list is locked to their own account inside the database, so even someone who skips the website gets back only their own saves. Hiding the Save button is not what protects it.**

What we actually saw: on the live site on 2026-12-01, test investor A saved a property, and when test investor B signed in and opened Saved, B could not see A's listings. The same thing happened in the earlier rehearsal on a local copy. What we do **not** claim: nobody has yet tested the lock by asking the database directly, without the website. That test is still listed as not run.

Update (2026-12-02): that direct database test has now run. Acting as investor B in the Supabase SQL Editor, the database returned, changed and deleted none of investor A's saved rows, and it rejected a row claiming A's account: PASS on all 7 checks (director-reported). See `docs/saved-properties/production-verification.md`, "Follow-up check: direct database privacy test". The sentence above, about someone who skips the website, is now tested at the database.

## What changed since the topic 1 handoff

The topic 1 note, [sprint7-topic1-saved-properties-handoff.md](sprint7-topic1-saved-properties-handoff.md), said the shortlist was "not on `main` and not on the public site". **That warning is outdated.** Topic 1's shortlist is done and live: it was merged into `main` and checked on the same Production URL.

- Feature branch that was merged: `feature/saved-properties`
- Merges into `main`: the shortlist code came in through pull request #114. The delivery notes came in through pull request #115 (merge commit `1125563`), which waited for a green check and a human review. Both are recorded in [merge-record.md](../saved-properties/merge-record.md).
- The first live sign-in failed because the live site had no Supabase settings. The three setting names were added in the hosting dashboard and the site was redeployed, and the second check passed. Both results are in [production-verification.md](../saved-properties/production-verification.md).

## Delivery proof

- Demo script, the clicks a sponsor demo follows: [../saved-properties/demo-script.md](../saved-properties/demo-script.md)
- What the rehearsal showed, including the misses: [../saved-properties/demo-rehearsal.md](../saved-properties/demo-rehearsal.md)
- Green merge: [../saved-properties/merge-record.md](../saved-properties/merge-record.md)
  - The automatic check (`quality`, from the existing `.github/workflows/pr-ci.yml`) passed on commit `9fc93b9`, run 46595124245. It installs, lints, typechecks, tests and builds the app.
  - A named human review followed: Ethan Jeppson, with Alyssa Jeppson as the second privacy reviewer.
  - Then the merge.
  - The workflow file was not edited, and no second workflow was added.
- Environment-variable name check: [../saved-properties/env-var-verification.md](../saved-properties/env-var-verification.md)
  - Names only. Values stay in the Vercel dashboard, not in git.
  - Includes a correction: the first reading wrongly said the names were set.
- Production verification: [../saved-properties/production-verification.md](../saved-properties/production-verification.md)
  - Stable URL, HTTP 200, the app showing, save, `/saved`, More like this, remove, and the second-investor check.
  - Hosting logs were empty, and they are recorded as empty.

Plain meanings for the technical words in these files:
- **RLS (Row Level Security)** is the database rule that limits each signed-in person to their own rows.
- **pr-ci** is the automatic check that runs on every pull request.
- **Hobby** is Vercel's free plan.

## What a hiring manager can check

I directed a coding agent to draft each delivery note, then judged every draft against the feature topic 1 had already built and against what I saw myself. When the record was wrong, I corrected it in the open and kept the history:
- the More like this miss in the first rehearsal
- the environment-variable reading that turned out to be wrong
- the first live sign-in failure

I did not treat a preview link, my own computer, or a "not found" page as the live site. I kept the merge waiting until the automatic check was green and a second person had reviewed privacy. More like this reuses the existing similarity helper (`searchPropertiesByText` in `src/lib/property-search.ts`, which calls the existing `match_properties`). No secrets, keys or connection strings appear in any of these notes.

## Honest next actions

- Ask the sponsor which one extra detail they want on the saved list next, for example a note per property or the date it was saved.
- Fix the small usability gaps on this same repo and the same Hobby project, as one small pull request: a Remove button on the Saved page, sign-out outside the dashboard, and a Search link in the menu.
- Run the direct database test of the privacy lock with two test accounts, which is still marked not run in `docs/saved-properties/verification-checklist.md`.
  - Update (2026-12-02): done, PASS on all 7 checks. See the update under "Privacy a sponsor can repeat".
- Practise the one-sentence privacy explanation above for interviews.

## What we did not do

No new app. No recreated properties table, no second `saved_properties` table, and no second embedding column. No second CI workflow. No new Vercel project and no new Supabase project. No secrets in this file.

## Notes this handoff is based on

- docs/handoff/sprint7-topic1-saved-properties-handoff.md
- docs/saved-properties/demo-script.md
- docs/saved-properties/demo-rehearsal.md
- docs/saved-properties/merge-record.md
- docs/saved-properties/env-var-verification.md
- docs/saved-properties/production-verification.md

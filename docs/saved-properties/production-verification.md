# Saved Properties production verification

Live proof on the existing Production site. Topic 1's local checklist is already completed. This file does not rebuild the feature.

Results are labelled **director-reported** (seen by Ethan Jeppson in the browser or the Vercel dashboard) or **agent-run** (`curl` and `gh` checks by the coding agent). Anything not seen says **not observed**.

## Result

- Result: PASS, on the second check, after a Production configuration fix. The first check on the same day was a FAIL. Both are recorded below.
- Checked at: first check about 2026-12-01 11:20 MST (18:20 UTC), FAIL. Second check 2026-12-01 11:59–12:05 MST (18:59–19:05 UTC), PASS.
- Checker: Ethan Jeppson (browser and dashboard), with agent-run status checks

## Production URL

- Copied from: docs/saved-properties/production-deploy-check.md
- URL used: https://forked-prei-share-org-repo-coral.vercel.app/
- Same existing Hobby project as Sprint 1: yes
- This address is a Preview URL, localhost, or the host dashboard: no
- Address seen and not accepted: `forked-prei-share-org-repo-knjgtdmon-ethan-j.vercel.app`, the unique link of one deployment (it has a deployment code in the host). It was listed in the Vercel dashboard and was not used as proof.

## First check (FAIL)

- What happened: on the Production login page, signing in showed "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. See docs/setup/supabase-env-checklist.md" (director-reported).
- Why (agent-run): the Production build served then, from commit `5869264` and built 2026-12-01 18:16 UTC, had no Supabase project address in its sign-in code (`/assets/supabase.client-Cw4wRj3C.js`). The `VITE_` values were empty when Vercel built it.
- Root cause (director-reported): the existing project had **no** environment variables set for Production. `docs/saved-properties/env-var-verification.md` had wrongly recorded all four names as present, and it is corrected in the same pull request as this file.
- Fix, on the existing project only: Ethan Jeppson added `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `SUPABASE_URL` for Production in the Vercel dashboard, then redeployed the Production deployment. `SUPABASE_SERVICE_ROLE_KEY` was left out on purpose, because no code reads it. No values were copied into git or chat. No new project was created, and no application code changed.
- After the fix (agent-run, about 18:56 UTC): the new sign-in code (`/assets/supabase.client-C4iZ7u9c.js`) contains the Supabase project address and has no `service_role` reference.

## HTTP status and screen (second check)

- How you checked: `curl -s -o /dev/null -w "%{http_code}"`, with and without `-L` (agent-run, 2026-12-01 18:55–18:57 UTC), and Chrome on the same URL (director-reported)
- Home status code: 200, with no redirect
- Home screen: the PREIshare app (director-reported, Chrome)
- Host 404 or NOT_FOUND seen: no
- Signed-out /saved: sent to the Log in page (director-reported). The status check showed 307 to `/login`, then 200 (agent-run). This is the sign-in gate working, not a 404.
- Signed-in /saved: a saved list with More like this under each saved property (see the walkthrough below). No in-app "could not load your shortlist" error was reported.

## Investor A walkthrough

- Account label: test investor A
- Saved a property from: a search result. Saved "Four-bedroom house near a top-rated elementary", and the button changed to "Saved — Remove" (director-reported).
- /saved after save: notes record a More like this block with "Studio above a driving school · Harbor City", "Fully leased duplex near the university · College Hill" and "Vacant commercial lot zoned for retail · Prairie Bend" (director-reported). Whether the "Saved properties" title and the house's own row were seen at that moment: not observed in the notes.
- Screenshot of a /saved row, sent later: "Secluded lakeside retreat with private dock" (Pine Hollow), with its description and a "More like this" block listing "Industrial loft above a nightclub strip · Harbor City", "Studio above a driving school · Harbor City" and "Ski-in mountain chalet with hot tub · Summit Peak" (director-reported screenshot). The screenshot does not show which account was signed in or the page title, so those are not observed.
- More Like This: showed three similar listings, as above. No empty or error message was reported.
- Removed one saved property: had to go back to search and find the property there to remove it. The remove button worked (director-reported). What `/saved` showed after the remove: not observed in the notes.

## Investor B privacy check

- Second account label: test investor B
- Could B see A's saved property: no (director-reported: "I don't see A's listings")
- B's /saved screen: A's listings not shown. The exact empty-state or list text: not observed.
- How B signed in: signed out from the dashboard, then signed in as B (director-reported)

## Deployment logs

- Project: existing Hobby project, not a new project
- Deployment: the Production deployment of commit `5869264` ("Merge pull request #118 from EthanJeppson/docs/saved-properties-env-names", director-reported), redeployed after the environment variables were added. The deploy check in `docs/saved-properties/production-deploy-check.md` named the earlier Production deployment of `1125563`. Later docs-only merges to `main` (#116, #117, #118) each made a newer Production deployment on the same project.
- Log view label: Logs
- Time window: 2026-12-01 11:59–12:05 MST, then again right after a fresh live visit (sign in as A, open /saved, refresh)
- What the logs showed: the log view was empty both times (director-reported). No paid log add-on was turned on.
- Secret values pasted: no

## Comparison

- Local checklist docs/saved-properties/verification-checklist.md: already completed; this file does not reopen it as unfinished work
- Mismatches with that checklist: none in behaviour. The live site showed the same sign-in gate, save and remove, More like this, and two-investor separation. Its known gaps showed up live: no Remove on `/saved`, and the Saved link leaves the dashboard frame.
- Mismatches with docs/saved-properties/demo-script.md:
  - Remove happens from search, not from `/saved`, as the script already says.
  - Sign out is only on the dashboard. To switch to investor B, the director had to go back to the dashboard to sign out.
  - The first check failed with "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY" until Production environment variables were added and the site was redeployed.
- Env name check docs/saved-properties/env-var-verification.md: corrected in this same pull request. The earlier version said all four names were present on Production; none were. No secret values are copied here.

## Fail rules applied

- Proof address was Preview, localhost, or a dashboard URL: no
- A 404 was treated as success: no
- Overall Result matches the evidence above: yes. The first check is FAIL because of the sign-in error. The second check is PASS: HTTP 200 on the stable URL, the app rendered, save, /saved, More like this and remove were seen, and B did not see A's saves. Empty Hobby logs are recorded as empty, not invented.

## Out of scope

- No new hosting project
- No application code changes in this check
- No second properties table, embedding column, or CI workflow
- UI fixes (a Remove button on `/saved`, keeping Saved inside the dashboard frame, sign-out outside the dashboard, a menu link to Search) are left for a separate pull request

## Raw notes

Director's notes, as written (2026-12-01):

> I've got Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. See docs/setup/supabase-env-checklist.md on https://forked-prei-share-org-repo-coral.vercel.app/login

> I am in environment variable and there are none set.

> added the three and redeployed, it's ready

> Time window (with timezone): 11:59 - 12:05 MST
> Home in browser: Chrome
> signed in as A then went to search
> Save: Saved Four-bedroom house near a top-rated elementary
> /saved after save: showed More like this — Studio above a driving school · Harbor City; Fully leased duplex near the university · College Hill; Vacant commercial lot zoned for retail · Prairie Bend
> Remove: Had to navigate back to search and pull it up in search to remove. remove button works.
> Had to navigate to the dashboard to be able to sign out, signed out. Signed in as B
> B's /saved: I don't see A's listings. Not sure where to find logs
> Pretty sure my redeployment id is Merge pull request #118 from EthanJeppson/docs/saved-properties-env-names (commit 5869264)

> No logs in vercel. […] logs still empty after a live visit

Follow-up answers: home page showed the PREIshare app; signed-out /saved sent me to the Log in page; the Save button changed to "Saved — Remove"; the /saved row is in the screenshot described above.

## Follow-up check: UI gaps closed (pull request #121)

Added 2026-12-01. The sections above are unchanged and still describe the first two checks.

- Change: pull request #121 (`feature/saved-ui-gaps`), merged into `main` at 2026-12-01 19:58 UTC as merge commit `50bdc04`, after the `quality` check passed. Reviewed and merged by Ethan Jeppson.
- URL used: https://forked-prei-share-org-repo-coral.vercel.app/ (the same stable Production URL, not a Preview URL or localhost)
- Home status code: 200 (agent-run `curl`, about 20:01 UTC)
- Result: PASS (director-reported). All four post-merge checks in the pull request passed:
  - Signed in as investor A, the menu shows Search and Saved, and both pages keep the dashboard sidebar.
  - On `/saved`, a row shows "Saved — Remove". After clicking it and reloading, the row is gone.
  - Sign out from `/saved` lands on `/login`. Signed in as investor B, A's saves are not shown.
  - At mobile width, the Menu button opens the panel with Search and Saved.
- Exact check time and screenshots: not recorded.
- This closes the four UI gaps listed under "Out of scope" above. The direct database privacy test in `docs/saved-properties/verification-checklist.md` (section 2) is still not run.

## Follow-up check: More like this opens in place (pull request #123)

Added 2026-12-02. The sections above are unchanged.

- Change: pull request #123 (`feature/more-like-this-expand`), merged into `main` at 2026-12-02 00:26 UTC as merge commit `6b724c7`, after the `quality` check passed. Reviewed and merged by Ethan Jeppson. Each More like this listing on `/saved` now opens in place with its asking price, description and the existing Save button.
- URL used: https://forked-prei-share-org-repo-coral.vercel.app/ (the same stable Production URL, not a Preview URL or localhost)
- Home status code: 200 (agent-run `curl`, about 00:29 UTC)
- Result: PASS (director-reported). All four post-merge checks in the pull request passed:
  - As investor A on `/saved`, clicking a More like this title shows the price, the description and Save.
  - Clicking Save changes it to "Saved — Remove". After a reload, the listing is its own row on `/saved`.
  - A similar listing that is already saved opens showing "Saved — Remove".
  - At mobile width, the titles are easy to tap and the open row fits without sideways scrolling.
- Exact check time and screenshots: not recorded.
- The direct database privacy test in `docs/saved-properties/verification-checklist.md` (section 2) is still not run.

## Follow-up check: PREIshare branding (pull request #125)

Added 2026-12-02. The sections above are unchanged. This change is site-wide, not only Saved Properties. It is recorded here because this file is the running Production record.

- Change: pull request #125 (`feature/preishare-branding`), merged into `main` at 2026-12-02 16:39 UTC as merge commit `9fbc1b7`, after the `quality` check passed. Reviewed and merged by Ethan Jeppson. It replaced the TanStack starter title, header, home, About page and footer with PREIshare content. In the dashboard header it removed the "Investor (demo)" placeholder and relabelled the badge "Demo data".
- URL used: https://forked-prei-share-org-repo-coral.vercel.app/ (the same stable Production URL, not a Preview URL or localhost)
- Result: PASS on all four post-merge checks.
  - The tab title reads "PREIshare". The header shows PREIshare with Home, Search, Dashboard and About, and has no links to TanStack. (agent-run, built-in browser, signed out, 2026-12-02 16:47 UTC)
  - The home page shows "Find properties by what you mean." and `/about` shows "Property data an investor can act on.". The footer reads "© 2026 PREIshare. Listings and dashboard figures are demo data." There was no "Your name here" and no console errors. (agent-run, same time)
  - At 375px width the home page fits exactly (scroll width 375 px), with no sideways scroll. (agent-run, same time)
  - Signed in, the dashboard header shows "Demo data" and no "Investor (demo)". (director-reported, 2026-12-02; exact time not recorded)
- Screenshots: not recorded.
- The direct database privacy test in `docs/saved-properties/verification-checklist.md` (section 2) is still not run.

## Follow-up check: direct database privacy test

Added 2026-12-02. The sections above are unchanged. Where they say the direct database privacy test is still not run, this section is the result.

- What it tests: section 2 of `docs/saved-properties/verification-checklist.md`, at the database instead of through the app. Can investor B read, change, delete or forge investor A's `saved_properties` rows by going straight to Supabase?
- Script: `docs/saved-properties/privacy-test.sql`. It switches to the `authenticated` role and sets the user id the way a signed-in token does, so the real Row Level Security policies decide each result. It uses no access token, anon key or service role key. Every update, delete and insert attempt is rolled back straight away.
- Dry run first (agent-run, 2026-12-02): on a local throwaway Postgres (PGlite) with the real `saved_properties` migration and a stand-in `auth` schema, all 7 checks passed. With an allow-everything policy added on purpose, checks 2–6 failed as they should and A's rows were still unchanged.
- Where it ran: the existing PREIshare Supabase project, Dashboard SQL Editor (director-run). The two test investors' emails were typed into the editor only, not into the repo or chat.
- Accounts: test investor A and test investor B (the same two labels as above).
- Result: PASS on all 7 checks (director-reported from a screenshot of the result table, 2026-12-02; exact run time not recorded):

| Step | Check | Expected | Actual |
| --- | --- | --- | --- |
| 1 | A reads own saved rows (control) | 1 or more (now 3) | 3 |
| 2 | B reads A's saved rows | 0 | 0 |
| 3 | B updates A's saved rows | 0 | 0 |
| 4 | B deletes A's saved rows | 0 | 0 |
| 5 | B inserts a row with A's user_id | rejected: new row violates row-level security policy | rejected: new row violates row-level security policy for table "saved_properties" (the end is cut off in the screenshot) |
| 6 | Signed-out (anon) reads the table | denied: permission denied for table saved_properties | denied: permission denied for table saved_properties |
| 7 | A's saved row count after the test | 3 | 3 |

- Limit: this checks the database policies, not the deployed server functions. The app side of the same question is the "Investor B privacy check" above. Nothing in CI runs this script.
- Secret values pasted: no.

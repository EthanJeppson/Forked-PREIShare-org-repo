# Saved Properties delivery plan

Status: topic 2 delivery plan. The shortlist already exists. This note does not build it again and does not merge.

Written 2026-11-30. Results are labelled **director-reported** (seen by the director) or **agent-run** (run by the coding agent). Anything not yet checked says **NOT RUN**.

## Where the work already is

- Repository: this existing PREIshare repo. Not a new app.
- Feature branch: `feature/saved-properties`
- What `git branch --show-current` printed: `feature/saved-properties` (agent-run, 2026-11-30). Director's own check: FILL_IN_BRANCH_NAME
- This branch is not what Production serves. Save, `/saved`, and More Like This are not live until a later merge to `main`.

## What I confirmed by reading (do not rebuild these)

| Doc I opened | One sentence I found | What it means for delivery |
| --- | --- | --- |
| `docs/handoff/sprint7-topic1-saved-properties-handoff.md` | The shortlist app code lives on `feature/saved-properties` and is not on `main` or the public site. | Topic 2 delivers this branch. It does not merge from the handoff itself. |
| `docs/saved-properties/feature-brief.md` | The only actor is the signed-in investor, who may read and change only their own shortlist. | The investor shortlist is already specified. Do not recreate it. |
| `docs/saved-properties/verification-checklist.md` | Typecheck and tests passed (14/14) on the branch; browser and two-investor checks are still NOT RUN. | Repo checks from topic 1 are done. This plan does not list them as missing. The browser checks happen in the demo and on Production. |
| `docs/saved-properties/production-readiness.md` | `/saved` is not live on Production; a healthy Production URL does not mean `/saved` is live. | The shortlist is not on Production until after merge. |
| `docs/vercel-hobby-setup.md` | There is one Vercel project on the free Hobby plan, and Production deploys from `main` only. | One Hobby project already exists. Production deploys from `main`. |

## Delivery order (this topic, later steps)

1. **Sponsor demo** of the branch, before anyone claims the public site has the feature. Show a signed-in investor saving a property, opening `/saved`, and seeing More Like This.
2. **One pull request** from `feature/saved-properties` into `main`. A pull request is a proposal, not a merge.
3. **Wait until the existing pr-ci check is green.** That check is `.github/workflows/pr-ci.yml` (check name `quality`). It already runs install, lint, typecheck, test, and build. Do not add a second workflow and do not edit that file.
4. **Human review** using the checklists already in `docs/ci`: `human-judgment-checklist.md`, `ai-pr-review-prompts.md`, and `branch-protection-checklist.md`. A green check is not a substitute for a person. A green check cannot see every privacy mistake.
5. **Merge to `main`** only after the green pr-ci check and the human review are both done. Not before.
6. **Production check** on the same Production URL recorded in `docs/vercel-hobby-setup.md`. Not localhost. Not a Preview URL. Not the host dashboard URL.

## Forbidden in this delivery

- Do not scaffold a new app.
- Do not create a new `saved_properties` table. Topic 1 already added it.
- Do not add a second continuous integration workflow.
- Do not create a new Vercel project or a new GitHub repository.
- Do not paste API keys, passwords, tokens, or `.env` values into this file.
- Do not treat a Preview URL, localhost, or a 404 as a successful ship.

## Same host only

- Host notes: `docs/vercel-hobby-setup.md`
- Plan: Hobby (free). One project for the whole course.
- Production URL: see `docs/vercel-hobby-setup.md` (do not invent a new project name here).
- What the Production URL returned today (agent-run `curl`, signed out, 2026-11-30): `/` HTTP 200, `/login` HTTP 200, `/saved` HTTP 404. The 404 on `/saved` is expected, because the shortlist code is not on `main` yet.
- What I saw on that URL today in a browser (director-reported): FILL_IN_APP_RENDERED_OR_404. A working homepage does not mean `/saved` is live.

## How I will know Production is healthy (later, after merge)

- Healthy means the Production URL returns HTTP 200 and the app renders.
- A 404, including a 404 on every route, is a failure. "Status below 500" is not success.
- After the merge, `/saved` should send a signed-out visitor to login, not show a 404.
- Deployment logs for the Production deployment of `main` are for the later check. A build log does not override a live 404.

## Risks a sponsor can read

- Until the merge, the public site will not show Saved Properties.
- Two investors must never see each other's saves. The database rule from topic 1 is the protection, not a hidden button. A real two-account test has not been run yet.
- If the `saved_properties` database change is not applied on the live database, Save can fail after the website updates. Topic 1 reports it was applied (director-reported). Confirm that with whoever manages Supabase. Do not put the key in git.
- If the live site's settings are missing in the hosting dashboard, Save or More Like This can fail even when the code is right. Those values stay in the dashboard.

## What this plan does not do

This file does not open a pull request, does not merge, and does not create the later demo, review, or production notes. Those are the next steps.

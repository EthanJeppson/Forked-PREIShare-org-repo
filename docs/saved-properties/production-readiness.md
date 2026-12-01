# Saved Properties production-readiness notes

Status: notes only, written 2026-11-30 on branch `feature/saved-properties` (from `main` at `ee9f620`). This note does not deploy, merge or change any setting.

Results are labelled **director-reported** (seen by the director in a browser or dashboard) or **agent-run** (run by the coding agent). Anything not run says **NOT RUN**.

Related: [feature-brief.md](feature-brief.md), [verification-checklist.md](verification-checklist.md), [../vercel-hobby-setup.md](../vercel-hobby-setup.md).

## Same Hobby project

- Host: the one existing Vercel Hobby project recorded in `docs/vercel-hobby-setup.md`, connected to `EthanJeppson/Forked-PREIShare-org-repo`. That doc records the plan as Hobby (free), confirmed by the director on 2026-10-04. It hasn't been re-confirmed since.
- Do not create a new Vercel project, a new GitHub repo, a `vercel.json`, or a second CI workflow. `.github/workflows/pr-ci.yml` (check `quality`) stays the only workflow.
- Production deploys from `main` on that one project. Stay on the free Hobby plan: no cron jobs, no Fluid Compute, no long `maxDuration`, no paid add-ons.

## Stable Production URL

- Production URL: `https://forked-prei-share-org-repo-coral.vercel.app/` (copied from `docs/vercel-hobby-setup.md`).
- Use only this URL for proof and later checks. Not localhost, not the Vercel dashboard, and not a Preview URL (one with a branch name, `-git-`, or a long hash in the host).
- What the Production URL returned on 2026-11-30:

| Path | Director-reported (browser) | Agent-run (`curl`, status only, signed out) |
| --- | --- | --- |
| `/` | App renders | HTTP 200 |
| `/saved` | Redirects to login | HTTP 307 → `/login` |
| `/login` | (not separately reported) | HTTP 200 |

- Still NOT RUN on Production: signing in, Save and Remove on `/search`, the `/saved` list and More Like This while signed in, and the two-investor test in the verification checklist. Whether the Production environment variables are set (for example `SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and the embedding settings) was not checked, so it is unknown here.

## What "healthy Production" means

- Healthy means the Production URL returns HTTP 200 **and** the existing app renders. On 2026-11-30, `/` meets that (director-reported and agent-run).
- A 404 (`NOT_FOUND`), including a 404 on every route, is a failure. "Status below 500" is not success.
- The deployment logs for the Production deployment of `main` are where a later check confirms which commit was published. Logs that say the build succeeded don't override a live 404. This note did not read the logs; which deployment and commit Production serves was not checked in the dashboard (NOT RUN).

## Server adapter reminder

TanStack Start on Vercel needs the Nitro server adapter. `vite.config.ts` on this branch has it (agent-run file read, 2026-11-30): `import { nitro } from 'nitro/vite'`, with the plugins in the order `tanstackStart()` → `nitro()` → `viteReact()`. The `nitro` package is in `package.json` (installed with `npm install nitro`).

If that adapter goes missing, the build can still succeed and every route can 404. Do not "fix" that by setting `outputDirectory` to `dist`, which treats the app as a static export and hides the real problem.

## Where the Saved Properties code is

- Feature: the Saved Properties shortlist (see `docs/saved-properties/feature-brief.md`). Repo checks are recorded in `docs/saved-properties/verification-checklist.md`.
- Current feature branch: `feature/saved-properties`. Each step was built there first, then merged.
- **Different from the lesson plan:** the shortlist code is already on `main`. The course checker reads `main`, so the director reviewed and merged each step through its own pull request (PRs #101–#110), each with a green `quality` check and a signed approval. The feature brief records this exception. Production deploys `main`, so it now serves that code: the `/saved` redirect above shows the route exists there.
- That does **not** prove the shortlist works on Production. Signed-in save, list, remove and More Like This have only been checked in the repo (typecheck, tests, build), not on the live site.
- Topic 2 therefore doesn't add a first merge. It's the review and verification pass: the demo, the human review of the finished feature, the open checklist items, and confirming everything on this same Production URL. Any further change still goes through a pull request with a green `quality` check and a human approval before it reaches `main`.

## Secrets stay out of git

- Supabase settings and other environment variables stay in the Vercel project dashboard (and in GitHub Actions secrets if CI ever needs one; today `pr-ci.yml` uses none). Locally they live in `.env.local`, which git ignores.
- This file contains no API keys, service-role keys, tokens, project refs or `.env` values. It names variables only.
- Do not commit a new environment variable to "make Saved Properties work". `SUPABASE_SERVICE_ROLE_KEY` is read by no code and must stay that way.

## Out of scope for this note

- Recreating `properties`, `property_listings`, `sample_listings`, pgvector or `match_properties`.
- Editing `.github/workflows/pr-ci.yml` or `vite.config.ts`, or adding a workflow.
- Deploying, redeploying, changing Vercel settings, or merging anything from this document.

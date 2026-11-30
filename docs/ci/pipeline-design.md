# PREIshare PR CI — Pipeline Design

## Purpose

Plain-language design for automated checks on every pull request for the
PREIshare dashboard. This document is the source of truth for the GitHub Actions
workflow we will write next (`.github/workflows/pr-ci.yml`). It does **not**
deploy anything and does **not** replace human review.

Built from three earlier docs, and only from them:

- [pr-pain-and-goals.md](pr-pain-and-goals.md): why PRs hurt today
- [ci-concepts-notes.md](ci-concepts-notes.md): what CI, green and red mean
- [project-ci-inventory.md](project-ci-inventory.md): which scripts really exist
  (checked at `main` = `e53b4ef`)

## Trigger

- **Event:** `pull_request`. That covers opening a PR, pushing new commits to it,
  and reopening it.
- **Branches:** PRs whose target (base) branch is `main`.
- **Not used:** push-to-`main`-only, a manual "Run" button only, or a schedule.
  Those either run after merge or don't run when a change is proposed (see the
  non-examples in `ci-concepts-notes.md`).
- **Goal:** every proposed change gets the same install → check → build loop
  before anyone discusses merging it.

## Ordered stages (happy path)

One job, on one GitHub-hosted Linux runner (`ubuntu-latest`), steps in this
order:

1. **Checkout** — get the PR's code onto the runner.
2. **Setup Node** — install one fixed Node.js major version (see "Node version"
   below), with npm's download cache turned on.
3. **Install dependencies** — `npm ci`: a clean install that follows
   `package-lock.json` exactly and fails if it doesn't match `package.json`.
4. **Lint** — `npm run lint` (`eslint .`, config in `eslint.config.js`). Added
   2026-11-30 (director-approved: ESLint + typescript-eslint).
5. **Typecheck** — `npm run typecheck` (`tsc --noEmit`). Checks types without
   building anything.
6. **Test** — `npm run test` (Node's built-in `node --test` on
   `src/**/*.test.ts`; no watch mode). Added 2026-11-30 (director-approved; no
   new dependency).
7. **Build** — `npm run build` (`vite build`, TanStack Start + Nitro). Catches
   broken imports, bundling and route errors on the PR, not after merge.

So the steps the workflow actually runs today are:
**checkout → setup Node → `npm ci` → `npm run lint` → `npm run typecheck` →
`npm run test` → `npm run build`.**

Why this order:

- Install comes before typecheck and build because both need `node_modules`.
- Typecheck comes before build because it is faster, and its error names the
  file and line. It is also the check that the Vercel build skips
  (`vite build` does not stop on type errors).
- Lint and test sit at steps 4 and 6: lint and typecheck first (cheap), then
  test, then build.

### Node version

- Rule: CI uses **the same Node.js major version as Vercel's build** (Vercel →
  Project Settings → Build and Deployment → Node.js Version), so CI and Vercel
  build the app the same way. Director decision, 2026-11-30.
- Vercel shows **24.x** (director-reported, 2026-11-30), so CI uses
  `node-version: "24"`. The repo has no `.nvmrc` or `engines` field, so if
  Vercel's setting changes, update the workflow by hand.
- Local development uses Node 25; that does not set the CI version.

## Commands / scripts (from inventory)

| Stage | Script or command (from project-ci-inventory) | Required on PR? |
|-------|-----------------------------------------------|-----------------|
| Install | `npm ci` (not a script; npm's clean install from `package-lock.json`) | Yes |
| Lint | `npm run lint` → `eslint .` | Yes |
| Typecheck | `npm run typecheck` → `tsc --noEmit` | Yes |
| Test | `npm run test` → `node --test "src/**/*.test.ts"` | Yes |
| Build | `npm run build` → `vite build` | Yes |

Scripts that exist but must **not** run in PR CI (from the inventory):

| Script | Why not |
|--------|---------|
| `typecheck:errors` | Teaching fixture; it is **meant to fail** |
| `dev`, `preview` | Start a server and never exit, so the job would hang |
| `generate-routes` | Not needed (`build` regenerates routes) and drops the `Register` block that `build` keeps |

No command in this design is invented. If a script is renamed or added later,
update the inventory first, then this table.

## Failure policy

- If any required step (`npm ci`, `npm run typecheck`, `npm run build`) exits
  with an error, the job fails and the PR shows a **red X**.
- When a step fails, the steps after it don't run. The log shows which step
  failed.
- **No `continue-on-error: true`** on any required step, and no tricks that hide
  a failure (for example `|| true`, or a step that only prints a message).
- There are no optional or experimental checks in this first version. If one is
  added later, it must be clearly labeled optional so it can't be confused with
  a required failure.
- A green check means "installs, typechecks and builds". **Humans still decide
  whether to merge.**
- `main` has no branch protection today, so a red X does not technically stop a
  merge. "Don't merge on red" is a team rule until a human decides to make this
  check required (open question).

## Caching intent

- **Cache npm's downloaded packages**, keyed on `package-lock.json`, so repeated
  runs install faster. When the lockfile changes, the cache key changes and
  fresh packages are downloaded.
- **Do not cache `node_modules`.** `npm ci` deletes it anyway, and caching it
  could hide a broken install.
- **Do not cache build output** (`.output/`, `dist/`). Every PR builds from
  scratch, so a stale build can't make a broken PR look green.
- The exact cache setting is chosen in the YAML step. This is intent only.

## Environment and secrets

- **No env vars and no secrets in this workflow.** The inventory showed that
  `npm ci`, `npm run typecheck` and `npm run build` all pass with no `.env` file
  and the Supabase variables unset (agent-run simulation on Windows; the first
  real run on a GitHub runner is the proof).
- None of these are set in CI: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
  `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. No dummy values either: the build
  doesn't need them.
- The workflow gets **read-only** access to the repo. It does not need to write
  comments, labels or code.
- PR CI never connects to any Supabase project (production or otherwise).
- If a future check needs an env var, it must be designed first: list the name,
  why it's needed, and whether it's a secret, then get director approval.

## Explicitly out of scope for this PR pipeline

- Production or staging **deploy**. Vercel keeps doing its own preview and
  production deploys through its GitHub integration; this workflow doesn't touch
  them.
- **Supabase**: no migrations, no SQL, no data writes, no reads, no calls to the
  `embed` Edge Function. Migrations stay pasted by a human into the SQL Editor.
- Running the app, signing in, or browser/end-to-end tests (Bucket B in the
  inventory).
- Adding more lint or test tools (beyond ESLint and `node --test`, approved
  2026-11-30), or browser / end-to-end test suites. Each is a separate decision.
- Type-checking the Deno Edge Function (`supabase/functions/`), which is
  excluded from `tsconfig.json`.
- Manual QA, product acceptance, and final merge approval (human review).
- AI auto-merge or unattended approval of PRs.
- Turning on branch protection (a human decision, listed below).

## Mapping back to PREIshare goals

| Required stage | Pain it addresses (`pr-pain-and-goals.md`) | Inventory source |
|----------------|--------------------------------------------|------------------|
| `npm ci` | "Install is only ever tested on the author's machine" | Repo facts: npm + `package-lock.json`; Bucket A item 1 |
| `npm run typecheck` | "Typecheck is manual and easy to skip"; Vercel's build doesn't stop on type errors | Scripts table: `typecheck` → `tsc --noEmit`; Bucket A item 2 |
| `npm run build` | "The cloud run we do have is a deploy preview, not a quality check" | Scripts table: `build` → `vite build`; Bucket A item 3 |
| Result on the PR (green / red) | "Reviewers redo the basics" | Bucket A evidence; `ci-concepts-notes.md` green vs red |

Not solved by this pipeline (still open or human):

- "Nothing blocks a merge": needs branch protection, a human decision.
- "There are no lint or test scripts yet": now covered by `npm run lint` and
  `npm run test` (added 2026-11-30); see `ci-scripts-notes.md`.
- "No written line between machine checks and human judgment": inventory
  Bucket C, and the AI review prompt pack in a later step. CI is a consistent
  signal; reviewers still own judgment, and AI review prompts will support that
  judgment, not replace it.

## Open questions / gaps

- [x] **Node version:** Vercel shows 24.x (director-reported, 2026-11-30); CI
      uses Node 24.
- [x] **Lint:** ESLint + typescript-eslint, `npm run lint` (director-approved,
      2026-11-30).
- [x] **Test:** Node's built-in test runner, `npm run test` (director-approved,
      2026-11-30). Unit tests only.
- [ ] **Tests that need a database:** none exist. If added later, they stay out
      of PR CI until there is a safe test setup with no production data.
- [ ] **Branch protection:** make this check required on `main`? When?
- [ ] **Line endings:** `npm run build` rewrites `src/routeTree.gen.ts`. On
      Windows only the line endings changed. This design doesn't check for a
      clean tree after build, so it doesn't matter now; confirm on Linux before
      adding such a check.

## Sign-off for next step

When this design is stable, Step 6 may scaffold `.github/workflows/pr-ci.yml`
from these stages only: trigger on `pull_request` to `main`; one Linux job;
checkout → setup Node (Vercel's major version, npm cache on) → `npm ci` →
`npm run typecheck` → `npm run build`; read-only permissions; no env vars, no
secrets, no deploy, no extra scope.

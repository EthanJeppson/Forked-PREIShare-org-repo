# PREIshare dashboard — CI project inventory

## Purpose

List what this repo can run automatically on a GitHub-hosted runner for pull
requests, what needs secrets or external services, and what stays human.
Downstream pipeline design must use only real package-manager and script names
found here.

Inspected on 2026-11-30 at `main` = `e53b4ef` (after PR #76). Inputs:
[pr-pain-and-goals.md](pr-pain-and-goals.md) and
[ci-concepts-notes.md](ci-concepts-notes.md).

## Repo facts (fill from the real project)

- **Package manager:** `npm`
- **Lockfile present:** `package-lock.json` only (no `pnpm-lock.yaml`, no
  `yarn.lock`). Manager and lockfile match.
- **Node/TypeScript app signals:** `package.json` (`"type": "module"`),
  `tsconfig.json` (strict, `noEmit`), `src/` (routes, components, lib, server).
- **Framework signals:**
  - React 19: `react`, `react-dom` in `package.json`.
  - TanStack Start + Router: `@tanstack/react-start`, `@tanstack/react-router`;
    `vite.config.ts` loads the `tanstackStart()` and `nitro()` plugins;
    file routes in `src/routes/`; generated `src/routeTree.gen.ts`.
  - Vite 8 + Nitro build (`vite build` writes `.output/`).
  - Tailwind v4: `@tailwindcss/vite`.
  - Supabase client library: `@supabase/supabase-js`; `supabase/migrations/`
    (3 SQL files) and `supabase/functions/embed/index.ts` (Deno Edge Function).
- **Test runner:** none found (no vitest, jest or `test` script).
- **Lint tool:** none found (no eslint, biome or `lint` script; no lint config).
- **Node version pin:** none (no `.nvmrc`, `.node-version` or `engines` field).

## Scripts discovered in package.json

Exact `scripts` block from `package.json`:

```json
"scripts": {
  "dev": "vite dev --port 3000",
  "generate-routes": "tsr generate",
  "build": "vite build",
  "typecheck": "tsc --noEmit",
  "typecheck:errors": "tsc --noEmit -p tsconfig.errors.json",
  "preview": "vite preview"
}
```

| Script name | Exact command (from package.json) | Role | In PR CI? |
|-------------|-----------------------------------|------|-----------|
| `typecheck` | `tsc --noEmit` | typecheck | Yes (Bucket A) |
| `build` | `vite build` | build | Yes (Bucket A) |
| `typecheck:errors` | `tsc --noEmit -p tsconfig.errors.json` | teaching fixture: checks `src/fixtures/*.errors.ts`, **meant to fail** | **No** |
| `dev` | `vite dev --port 3000` | local dev server (runs until stopped) | No |
| `preview` | `vite preview` | serves a finished build (runs until stopped) | No |
| `generate-routes` | `tsr generate` | regenerates the route tree; drops the `Register` block that `build` keeps | No |

Install is not a script: CI uses `npm ci` (clean install from
`package-lock.json`).

Missing common checks:

- typecheck: present (`typecheck`)
- build: present (`build`)
- lint: **MISSING**
- test: **MISSING**

> **Update 2026-11-30:** after this inventory, `lint` (`eslint .`) and `test`
> (`node --test "src/**/*.test.ts"`) were added with director approval. See
> [ci-scripts-notes.md](ci-scripts-notes.md) for the current scripts.

## Bucket A — Headless-safe on GitHub-hosted runners

Needs only a clean checkout, `npm ci` from the lockfile, and public npm
packages. No env vars, no secrets, no network calls to Supabase.

1. **`npm ci`** — install exactly what `package-lock.json` says. Catches a
   missing or mismatched dependency that only works on the author's laptop.
2. **`npm run typecheck`** — `tsc --noEmit` over all `**/*.ts` / `**/*.tsx`
   (excluding `node_modules`, `src/fixtures/*.errors.ts` and
   `supabase/functions`). This is the check the Vercel build does not do.
3. **`npm run build`** — `vite build` (TanStack Start + Nitro). Catches import,
   bundling and route-generation errors.

Order: install → typecheck → build. Typecheck goes before build because it is
the faster, more specific failure.

**Evidence (agent-run simulation, not proof of the real runner):** in a fresh
`git worktree` of `main` with no `.env` / `.env.local` file and the four
Supabase variables unset, on Windows with Node 25.8.2 / npm 11.11.1:
`npm ci` exit 0 (211 packages), `npm run typecheck` exit 0, `npm run build`
exit 0. This was my machine, not a GitHub Linux runner, so the first real CI
run is the actual proof.

Why the build works without env: every Supabase env read is inside a function
that runs at request time, not when the module loads (`createBrowserSupabaseClient`
in `src/lib/supabase.client.ts`, the server helper in `src/lib/supabase.server.ts`).
So `vite build` never needs the values. A missing value only fails when the app
runs.

## Bucket B — Needs secrets, env, or external services

Not in the first PR CI job.

| Check or step | Why it is not headless-safe | What would be required later |
|---------------|-----------------------------|------------------------------|
| Running the app and signing in (`/login`, `/dashboard/*`) | Needs `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL` and a live Supabase project with real users | A separate test Supabase project, test users, CI secrets, and a written plan — director decision |
| Semantic search (`POST /api/properties/search`, `/search`) | Calls the deployed `embed` Edge Function and `match_properties` in the live database | Same as above, plus the embed function reachable from CI |
| Seed script (`scripts/seed-property-embeddings.ts`) | Calls the `embed` function over the network; writes a SQL file for a human to paste | Stays manual. (It is still type-checked in Bucket A, because `tsconfig.json` includes it) |
| Applying `supabase/migrations/*.sql` | Applied by pasting into the Supabase SQL Editor; no CLI or `supabase/config.toml` in the repo | Stays manual. Never from PR CI |
| Edge Function `supabase/functions/embed/index.ts` | Deno code, excluded from `tsconfig.json`; deployed by hand in the Supabase dashboard | A Deno check step could be designed later; out of scope now |
| Anything using `SUPABASE_SERVICE_ROLE_KEY` | Bypasses RLS. No code reads it today | Never in PR CI |
| Vercel preview / production deploy | Already run by Vercel's own GitHub integration, with env vars stored in Vercel | Leave as is; CI does not deploy |
| Checklist rows that need a browser or the real project (for example the Sprint 4 rows 5.1 and 5.2b, still not run) | Need a person, a browser and live data | Stay human-run and director-reported |

## Bucket C — Human judgment (not a green checkmark)

- Does the change do what PREIshare needs (product intent), and does the
  dashboard look and read right (UX)?
- Security-sensitive design: auth and session cookie handling, RLS policies,
  what runs in server functions vs the browser, new env var uses (any use of
  `SUPABASE_SERVICE_ROLE_KEY` needs director approval and a written reason).
- New SQL migrations: correct, safe, and never an edit to an applied one.
- Whether search results are good enough (scores are compressed ~0.76–0.94;
  there is no "no good match" threshold).
- AI review suggestions: a person decides whether each one matters.
- Whether to merge. A green check means "installs, typechecks, builds", not
  "approved".

## Supabase / env caveats for CI

- **Env var names** in `.env.example` (values never committed):
  `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`,
  `SUPABASE_SERVICE_ROLE_KEY`.
- **Env reads in `src/`:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  (`supabase.client.ts`); `SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  (`supabase.server.ts`); `NODE_ENV` (`src/lib/auth/session.ts`).
  `SUPABASE_SERVICE_ROLE_KEY` is read by no code.
- **Needed by Bucket A:** none (see the simulation above).
- **Local-only or dashboard-only steps:** migrations pasted into the SQL Editor;
  the `embed` function deployed and configured (including Verify JWT) in the
  dashboard; seed SQL pasted by hand; env vars set in Vercel and `.env.local`.
- **Recommendation for Sprint 6 PR CI:** first pipeline uses Bucket A only:
  `npm ci` → `npm run typecheck` → `npm run build`. No env vars and no secrets
  in the workflow.

## Risks and open questions

- **Node version:** no pin in the repo. Local is Node 25. The workflow must pick
  one on purpose (director decision); the choice should match what Vercel uses.
- **`"latest"` versions:** `@tanstack/react-start`, `@tanstack/react-router`,
  `@tanstack/react-devtools` and `@tanstack/devtools-vite` are `"latest"` in
  `package.json`. `npm ci` installs the locked versions, so CI is stable, but
  any `npm install` that updates the lockfile can pull new versions.
- **Leftover `"pnpm"` block** in `package.json` (`onlyBuiltDependencies`). npm
  ignores it, and there is no pnpm lockfile, so it is not a conflict, but it can
  confuse a reader or an agent into picking pnpm.
- **`src/routeTree.gen.ts` is regenerated by `npm run build`.** In my Windows
  simulation the only change was line endings. On a Linux runner it should be
  unchanged; if the workflow ever checks for a clean tree after build, verify
  this first.
- **Interactive or long-running scripts:** `dev` and `preview` never exit on
  their own; keep them out of CI.
- **Lint and test are MISSING.** Adding either means choosing a tool and a new
  dependency, which needs director approval first.
- **Making the check required:** `main` has no branch protection today.

## Link back to earlier docs

- **Pains addressed by Bucket A** (from `pr-pain-and-goals.md`):
  - "Install is only ever tested on the author's machine" → `npm ci`.
  - "Typecheck is manual and easy to skip" and "Vercel's build does not stop on
    type errors" → `npm run typecheck`.
  - "The cloud run we do have is a deploy preview, not a quality check" → a
    separate checks-only workflow running all three steps.
  - "Reviewers redo the basics" → result shown on the PR.
- **Not addressed by Bucket A:** lint/test (MISSING), merge blocking (needs
  branch protection), and the machine-vs-human line (Bucket C).
- **CI idea used** (from `ci-concepts-notes.md`): the same automated checks on
  every PR, before merge, on a clean shared machine.

## Source files inspected

- `package.json` (scripts, dependencies, `"pnpm"` block)
- `package-lock.json` (only lockfile at the root)
- `tsconfig.json`, `tsconfig.errors.json`
- `vite.config.ts`, `app.config.ts`
- `.env.example` (names only)
- `src/lib/supabase.client.ts`, `src/lib/supabase.server.ts`,
  `src/lib/auth/session.ts` (env reads)
- `src/routes/`, `src/routeTree.gen.ts`
- `supabase/migrations/`, `supabase/functions/embed/index.ts`
- `scripts/seed-property-embeddings.ts`
- Root listing: no `.github/`, `.nvmrc`, `.node-version`, eslint/biome/prettier,
  vitest/jest config

# CI scripts notes — PREIshare dashboard

Every command PR CI runs, and how to run the same thing on your laptop. If this
file and [`.github/workflows/pr-ci.yml`](../../.github/workflows/pr-ci.yml)
ever disagree, the workflow is what actually runs: fix this file.

Related: [pipeline-design.md](pipeline-design.md) (why this order),
[project-ci-inventory.md](project-ci-inventory.md) (what the repo had before
lint and test were added).

## Package manager

- CI uses: **npm** (`cache: npm` in `actions/setup-node`).
- Lockfile: `package-lock.json`. There is no pnpm or yarn lockfile. (Ignore the
  leftover `"pnpm"` block in `package.json`; npm doesn't read it.)
- Node: **24** in CI (matches Vercel's Node.js Version setting). Local
  development may use a newer Node; if a check passes locally but fails in CI,
  try Node 24.

## Scripts CI calls (must match package.json and pr-ci.yml)

Runs in this order. If a step fails, the job stops there and the PR shows a red X.

| CI step | package.json script | Exact local command | What it runs | Purpose |
|---------|---------------------|---------------------|--------------|---------|
| Install dependencies | (none; npm built-in) | `npm ci` | clean install from `package-lock.json` | Same packages as everyone else |
| Lint | `lint` | `npm run lint` | `eslint .` (config: `eslint.config.js`) | Common bugs and React hooks mistakes |
| Typecheck | `typecheck` | `npm run typecheck` | `tsc --noEmit` | TypeScript errors, without building |
| Test | `test` | `npm run test` | `node --test "src/**/*.test.ts"` | Unit tests; runs once and exits |
| Build | `build` | `npm run build` | `vite build` (TanStack Start + Nitro) | Production build compiles |

No step has `continue-on-error`. No step needs env vars or secrets.

## package.json script entries CI depends on

```json
{
  "scripts": {
    "build": "vite build",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "test": "node --test \"src/**/*.test.ts\""
  }
}
```

`lint` and `test` were added on 2026-11-30 with director approval:

- **Lint:** ESLint with recommended rules only (`@eslint/js`,
  `typescript-eslint`, `eslint-plugin-react-hooks`). It skips build output,
  `src/routeTree.gen.ts`, `supabase/functions/` (Deno) and the deliberate-error
  fixtures `src/fixtures/*.errors.ts`.
- **Test:** Node's built-in test runner. No extra dependency: Node strips the
  TypeScript types itself. A test file is any `src/**/*.test.ts`. Today:
  `src/lib/format.test.ts` and `src/lib/listings/schema.test.ts` (8 tests).

Scripts CI does **not** call: `typecheck:errors` (meant to fail), `dev` and
`preview` (never exit), `generate-routes` (`build` already regenerates routes).

## Writing a new test

1. Put it next to the code: `src/lib/thing.ts` → `src/lib/thing.test.ts`.
2. Use `import { test } from 'node:test'` and `import assert from 'node:assert/strict'`.
3. Import the code with its `.ts` extension, for example `from './thing.ts'`.
4. Keep it offline: no Supabase, no network, no env vars.
5. Run `npm run test`.

## Intentional gaps

- **No browser or end-to-end tests** (no Playwright or Cypress). Sign-in,
  dashboards and `/search` are still checked by a person.
- **No tests that need Supabase** or any network service. They would need
  secrets and a test project; out of scope.
- **Few unit tests so far:** only formatting and listing validation. Server
  functions, auth/session code and search are not unit-tested.
- **No formatting check** (no Prettier). Lint does not enforce style.
- **The Deno Edge Function** (`supabase/functions/embed/`) is neither linted nor
  type-checked by CI.
- **No deploy and no secrets** in this workflow. Vercel deploys on its own.
- **Not required to merge:** `main` has no branch protection, so a red X is a
  "don't merge" team rule, not a lock.

## How to reproduce a CI failure locally

From the repo root, in the same order as the workflow (PowerShell):

1. Get the PR branch: `git switch <branch-name>` then `git pull`.
2. `npm ci`
3. `npm run lint`
4. `npm run typecheck`
5. `npm run test`
6. `npm run build`
7. Fix the first one that fails, run it again until it passes, then continue
   down the list. Push when all of them pass; CI runs again on the push.

Tips:

- Open the failed run from the PR's checks list; the red step's name tells you
  which command to run.
- If the dev server is running, stop it (Ctrl+C) first. `npm run build`
  rewrites `src/routeTree.gen.ts` line endings on Windows; undo that with
  `git restore src/routeTree.gen.ts` before switching branches.

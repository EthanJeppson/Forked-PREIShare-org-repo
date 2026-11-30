# PREIshare PR pain points and Sprint 6 CI goals

This is the shared starting point for Sprint 6. Later CI and AI-review steps
read this file. It describes the problem and the goals only: there is no
workflow file, no secret, and no deploy step here.

Facts checked against the repo on 2026-11-30 (main at `e5bab32`):

- `package.json` scripts: `dev`, `build`, `preview`, `typecheck`,
  `typecheck:errors`, `generate-routes`. There is **no** `lint` or `test` script.
- There is no `.github/` folder, so no GitHub Actions run today.
- The only checks on a pull request are Vercel's (a preview build and its
  preview comments).
- `main` has no branch protection, so no check is required before merge.

## Client need (in my own words)

When someone on the PREIshare dashboard team opens a pull request, nobody can
be sure the TypeScript actually type-checks or that the project installs and
builds from a clean start, because those checks only happen if the author
remembers to run them on their own laptop. We want the same checks to run
automatically on every pull request and show a clear pass or fail on the PR,
while a person still reads the change and decides whether it gets merged.

## Current PR pain points

- **Install is only ever tested on the author's machine.** Nobody installs
  dependencies from scratch (`npm ci`) for a PR, so a missing or mismatched
  package in `package.json` / `package-lock.json` can slip through.
- **Typecheck is manual and easy to skip.** `npm run typecheck` exists, but
  only runs if the author remembers. Vercel's build runs `npm run build`
  (`vite build`, assuming the default build command), which does not stop on
  TypeScript type errors, so a type error can pass the only
  cloud check we have.
- **The cloud run we do have is a deploy preview, not a quality check.** Vercel
  builds a preview for each PR, but it was set up to deploy the app, not to run
  our checks, and nothing about it is written down as "the PR check".
- **Nothing blocks a merge.** `main` has no branch protection and no required
  checks, so a PR can be merged while something is broken.
- **There are no lint or test scripts yet.** So "did you lint and test it?" has
  no answer at all today.
- **Reviewers redo the basics.** A reviewer who wants to know "does this even
  typecheck?" has to pull the branch and run it themselves, instead of spending
  that time on design and risk.
- **There is no written line between machine checks and human judgment**,
  including what AI-assisted review is and is not allowed to decide.

## Automated CI goals (machines should do these on every PR)

- Install dependencies in a clean environment from the lockfile (`npm ci`).
- Run TypeScript typecheck (`npm run typecheck`).
- Build the TanStack Start / React dashboard (`npm run build`).
- Lint: **not yet.** There is no lint script. Adding one (and any tool it
  needs) is a separate decision the director must approve first.
- Test: **not yet.** There is no test script. Same rule as lint.
- Fail the PR check with a clear message when any required step fails, and
  show which step failed.

Note: `npm run typecheck:errors` is meant to fail (it checks deliberate-error
fixtures in `src/fixtures/`). It is **not** a CI goal.

## Human review stays in charge

- A person approves the PR or asks for changes. CI does not approve anything.
- A person judges product and UX risk, security-sensitive logic (auth,
  sessions, RLS, server functions) and how data is handled.
- A person decides whether to merge, **even when every check is green.** Green
  CI means "it installs, typechecks and builds", not "it is a good change".
- AI review prompts are help for the human reviewer only. An AI comment is never
  permission to merge, and a human stays accountable for the merge decision.
- Secrets, Supabase access, Vercel environment variables and production access
  are managed by people, outside the PR automation designed in this sprint.

## Out of scope for this sprint (do not solve in the goals brief)

- Deploying to production from the PR workflow. (Vercel's existing preview and
  production deploys stay as they are.)
- Fully automated merge, including any "AI merges the PR" setup.
- Adding secrets or connecting live Supabase from CI.
- Performance or load testing.
- New app features that are not about CI quality.

## Success signals

Each of these can be checked by looking at a real pull request:

- Opening a PR, or pushing a new commit to it, starts one CI workflow that
  appears in the PR's checks list next to Vercel's.
- The workflow's steps run in this order: install, typecheck, build (then lint
  and test once those scripts exist).
- A PR with a deliberate type error shows a red check on the PR page, and the
  log names the typecheck step, without anyone running it locally.
- A PR with no problems shows a green check for the same workflow.
- An AI-assisted review prompt pack exists in the repo and says in writing that
  a human makes the merge decision.
- A short handoff doc explains what is automated and what humans own, readable
  by someone who has not seen this tutorial.

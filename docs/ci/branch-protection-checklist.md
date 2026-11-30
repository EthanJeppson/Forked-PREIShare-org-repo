# Branch protection checklist (PREIshare PR CI)

## Purpose

Connect the green/red signal from
[`.github/workflows/pr-ci.yml`](../../.github/workflows/pr-ci.yml) to merge
policy on `main`. This is a handoff for a maintainer with **admin** rights on
the repository (Settings → Branches, or Settings → Rules → Rulesets).

**Status on 2026-11-30: branch protection is NOT enabled.** `main` has no
protection rules. This file only prepares the change. Contributors without
admin rights prepare and verify the checklist; a maintainer flips the settings.

Related: [pipeline-design.md](pipeline-design.md),
[ci-scripts-notes.md](ci-scripts-notes.md),
[pr-pain-and-goals.md](pr-pain-and-goals.md) (pain: "Nothing blocks a merge").

## Protected branches

- [ ] Protect `main`. It is the only merge target in `pipeline-design.md`; do
      not add other branches unless the design changes first.

## Required status checks

- [ ] Turn on **Require status checks to pass before merging**.
- [ ] Add exactly one required check: **`quality`**.
  - This is the job's `name:` in `pr-ci.yml` (job id `ci`, workflow `PR CI`).
    On a PR it appears in the checks list as **PR CI / quality**; in the
    branch-protection search box, type `quality`.
  - GitHub only offers a check in that search box after it has run at least
    once. Confirm it on a real PR run before saving.
  - **Do not rename the job** after this is enabled. A renamed job no longer
    matches, and every PR waits forever for a check called `quality` that never
    reports ("Expected — Waiting for status to be reported"). If you must rename
    it, update this setting and this file in the same change.
- [ ] **Require branches to be up to date before merging:** recommended. It makes
      the last `quality` run reflect the PR merged with the latest `main`. Trade-off:
      after anything else merges, open PRs must click "Update branch" and wait for
      CI again (about 30 seconds today). Turn it on when two or more PRs are often
      open at once; it matters little while PRs merge one at a time.

## What CI already enforces (automated, inside `quality`)

In this order; the first failure stops the job and turns the check red:

1. Install dependencies — `npm ci`
2. Lint — `npm run lint`
3. Typecheck — `npm run typecheck`
4. Test — `npm run test`
5. Build — `npm run build`

Runs on every PR into `main` when it is opened, gets new commits, or is
reopened. A newer push cancels the older run for the same PR.

## What humans still own (not optional)

- [ ] At least one person reviews the change before merge. Green means
      "installs, lints, typechecks, tests and builds", not "approved".
- [ ] Product intent, UX, security-sensitive logic (auth, sessions, RLS, server
      functions), new SQL migrations, and env var / secret changes are judged by
      a person.
- [ ] AI-assisted review prompts (a later step) are helpers only. Never
      auto-merge, and never approve, on AI output alone.
- [ ] The merge button is pressed by a person. No auto-merge is set up.
- [ ] **"Require a pull request before merging" + "Require approvals":** decide
      deliberately. GitHub does not let an author approve their own PR. In a
      repo where one person writes and merges PRs, requiring 1 approval blocks
      every merge unless admins are allowed to bypass. Enable required approvals
      once there is a second reviewer.

## What not to require yet

- [ ] **Vercel** and **Vercel Preview Comments** checks: they are deploy previews
      run by Vercel's own integration, not quality gates, and they depend on an
      outside service. Don't make them required.
- [ ] No deploy or production jobs on pull requests (there are none; keep it so).
- [ ] No secrets in `pr-ci.yml` just to make a check pass. The workflow needs no
      env vars today.
- [ ] No optional, experimental or flaky checks. There are none in `pr-ci.yml`;
      if one is added later, keep it out of the required list until it is stable.
- [ ] No required browser / end-to-end tests (none exist; see the gaps in
      `ci-scripts-notes.md`).

## Readiness sign-off

- [x] Workflow file path: `.github/workflows/pr-ci.yml`
- [x] Trigger: `pull_request` into `main`, types `opened`, `synchronize`, `reopened`
- [x] Concurrency: `${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}`
      with `cancel-in-progress: true`
- [x] Required check name decided: `quality` (renamed from
      "Install, lint, typecheck, test, build" on 2026-11-30, before protection)
- [ ] `quality` seen on a real PR check run (PR number / link): __________________
- [ ] Maintainer who can edit branch protection: __________________
- [ ] Date protection was enabled and verified: __________________

## Notes for Sprint 6 handoff

Once `quality` is required, a red check blocks the merge button instead of
relying on the "don't merge on red" team rule. A green check means the
automated gates passed — not that product or security review is done. Until a
maintainer enables the setting, `main` stays unprotected and this file is a plan,
not a fact.

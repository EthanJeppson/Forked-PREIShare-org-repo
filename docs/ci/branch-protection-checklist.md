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

## Enforcement record

This section was added after the existing checklist. The sections above stay in
this file. They describe the rules we intended, and the "Status on 2026-11-30"
line near the top was written before this attempt. This section records what
GitHub actually saved. Branch protection is a GitHub website setting, not code.
Writing this file does not turn a rule on. A rule that did not save is not
enforced. Do not describe it as on.

- Date: 2026-11-30
- GitHub user who tried: EthanJeppson (Ethan Jeppson)
- Repository visibility seen on the repo page: public
- Could open Settings and change rules: yes, I am an admin, and the save worked
- Screen used: classic branch protection (Settings → Branches). No ruleset was
  created.
- Branch name pattern: `main`
- Paid upgrade: No paid GitHub upgrade was purchased. No trial was started.

Sources: Ethan Jeppson made the change on the Settings page and confirmed it
after a refresh (director-reported). A read-only `gh api` check of `main`'s
branch protection, run by the coding agent on the same day, showed the same
settings (agent-run). The coding agent did not change any setting.

### Intended rules versus what saved

Roles copied from `docs/ci/pr-approval-roles.md`: the approver is Ethan
Jeppson (human reviewer) and the merger is Ethan Jeppson (maintainer), the same
person. The role map does not state an approval count, so the count defaulted
to 1, because this gate needs at least one human approval.

- Require a pull request before merging. Wanted: yes. Result: saved. What I
  saw after refresh: the rule for `main` was still listed with this setting
  on.
- Human approvals before merge. Count: 1. Approver from
  `docs/ci/pr-approval-roles.md`: Ethan Jeppson, the human reviewer. The count
  is at least 1. The AI assistant is not an approver. Result: saved. What I saw
  after refresh: the setting was still on. Open sample pull request #97 shows
  "Review required" and "Merging is blocked" until 1 approving review exists.
- Required status check from the existing workflow
  `.github/workflows/pr-ci.yml`. Exact check name selected: `quality` (the job
  name in workflow "PR CI", reported by GitHub Actions). It is the only
  required check, and the Vercel checks are not required. No new workflow was
  added. Result: saved. What I saw after refresh: `quality` was still listed
  as required. Pull request #97 lists the checks as passed.
- Who may merge, from `docs/ci/pr-approval-roles.md`: Ethan Jeppson, the
  maintainer. Did GitHub limit merge to that person? no. Result: not
  attempted. "Restrict who can push" was not used, so this limit is not
  enforced by GitHub.

Also left off on purpose: require branches to be up to date, lock branch,
required signed commits, required deployments and required linear history.
Force pushes and branch deletion on `main` are not allowed.

### Gaps

- Admins can bypass the rule. "Do not allow bypassing the above settings" was
  left off on purpose, because GitHub does not let the account that opens a
  pull request approve it, and every pull request here opens under Ethan
  Jeppson's account. GitHub shows admins a "Merge without waiting for
  requirements to be met (bypass rules)" box. No person was added to a bypass
  list. Until a second human reviewer exists, a merge by bypass is not a
  GitHub-enforced approval. The human approval is still the signed written note
  described in `docs/ci/pr-approval-roles.md`.
- Who may merge is not limited by GitHub (not attempted). The rule that only
  Ethan Jeppson merges is a written rule, not a GitHub setting.
- "Require branches to be up to date" is not enforced (left off, as the
  checklist above allows while pull requests merge one at a time).

### What humans still do

People still follow `docs/ci/human-judgment-checklist.md` and
`docs/ci/ai-review-orchestration.md` before merge, including when GitHub's rule
is bypassed or did not save. The sample review in
`docs/ci/sample-pr-review/critique-and-prompt-revision.md` is advice only and
is not a required status check. As `docs/ci/ai-review-overlay-brief.md`
already says, the AI may suggest findings but may not approve or merge a pull
request. The AI assistant is not an approver and not a required check. The
existing pr-ci workflow remains the only automated check this record tried to
require. Sample pull request #97 stays open and is not merged.

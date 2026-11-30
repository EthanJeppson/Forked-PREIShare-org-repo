# PREIshare Sprint 6 — Stakeholder Handoff

**Audience:** PREIshare product owners, tech leads, and reviewers
**Sprint goal:** Continuous integration on every pull request + AI-assisted
review that does not replace human judgment
**Date:** 2026-11-30
**Author:** Ethan Jeppson (director and reviewer); drafted with a coding agent
from the Sprint 6 docs listed in section 7

---

**Short on time?** Read [section 9](#9-one-paragraph-executive-summary) (one
paragraph), then [section 4](#4-how-to-enable-branch-protection-operator-checklist):
one admin action is still needed before a red check actually blocks a merge.

---

## 1. Client story recap (why we did this)

Before this work, a pull request was only checked if its author remembered to
run the checks on their own laptop. Specifically
([pr-pain-and-goals.md](pr-pain-and-goals.md)):

- Nobody installed the project from a clean start, so a missing package could
  slip through.
- Type-checking was manual and easy to skip, and the only cloud run (Vercel's
  preview build) does not stop on type errors.
- There were no lint or test scripts at all.
- Nothing stopped a merge, so broken code could reach `main`.
- Reviewers re-did "does it even build?" instead of judging design and risk.

**What changed:** every pull request into `main` now gets the same automatic
check run on GitHub Actions, and the result shows on the PR. Lint and unit-test
scripts were added so there is something to run. Humans still decide whether a
change is correct for the product and whether to merge it.

**Source notes:** `docs/ci/pr-pain-and-goals.md`, `docs/ci/pipeline-design.md`

---

## 2. What is automated on every pull request

Everything below lives in one workflow, **PR CI**, with one job, **`quality`**
([`.github/workflows/pr-ci.yml`](../../.github/workflows/pr-ci.yml)).

| Stage | What runs (real step name → command) | Where defined |
| --- | --- | --- |
| Trigger | Pull requests into `main`: when opened, when new commits are pushed, when reopened. A newer push cancels the older run for the same PR. | `pr-ci.yml` `on:` and `concurrency:` |
| Setup | "Check out repository" → "Set up Node.js" (Node 24, matching Vercel, with npm download cache) → "Install dependencies" (`npm ci`, a clean install from the lockfile) | `pr-ci.yml` |
| Quality gates | "Lint" (`npm run lint`) → "Typecheck" (`npm run typecheck`) → "Test" (`npm run test`, 8 unit tests today) → "Build" (`npm run build`). Cheap checks first, build last, as chosen in `pipeline-design.md`. | `pr-ci.yml` + `docs/ci/ci-scripts-notes.md` |
| Failure behavior | The first failing step stops the job and the PR shows a red **PR CI / quality** check naming that step. Merge will be blocked only once branch protection is on (not yet). | `docs/ci/branch-protection-checklist.md` |

**Plain-language summary for stakeholders:**
If the project won't install, has a lint error, a type error, a failing unit
test, or won't build, the PR shows a red `quality` check. Fix the PR before
merging; don't merge around the check.

**What CI does *not* do (by design):**
- Does not deploy anything. (Vercel keeps doing its own previews and production
  deploys separately.)
- Does not touch Supabase: no database, no migrations, no sign-in.
- Does not approve product or UX decisions, and does not replace reading the diff.
- Uses no secrets or env vars at all, so there are none to print in logs.
- Does not test in a browser (no end-to-end tests).

---

## 3. What humans still decide

| Decision | Owner | Why it stays human |
| --- | --- | --- |
| Merge approval (and pressing merge) | Reviewer / maintainer | Green `quality` proves it installs, lints, type-checks, passes 8 unit tests and builds, not that the feature is right or safe |
| Product and UX: does it do what PREIshare needs, does it read right | Product owner / reviewer | No automated check judges intent or usability |
| Auth, sessions, Supabase row access (RLS), SQL migrations | Reviewer / tech lead | CI never runs against Supabase; these risks are invisible to it |
| Using AI review prompts | Reviewer | AI can miss context, security nuance or product intent; its output is advice |
| Secret and env configuration (Vercel, `.env.local`, Supabase dashboard) | Maintainer | Credentials never go in the workflow file, the repo or a PR; any use of the Supabase service-role key needs explicit approval and a written reason |
| Enabling required status checks | Repo admin | Branch protection is a repository setting, not something the YAML can turn on |
| Accepting a failing or flaky check | Tech lead | A failure needs a fix or an explicit decision, not repeated re-runs. (No flaky failures seen so far.) |

**AI-assisted review boundary:**
The prompt pack in [ai-pr-review-prompts.md](ai-pr-review-prompts.md) has three
copy-paste prompts: a plain-language summary of the diff, PREIshare-specific
risk flags (auth, Supabase data access, migrations, secrets, weakened CI), and
questions for the human reviewer. Every prompt forbids the AI from approving,
saying "LGTM" or recommending a merge, tells it to ignore any "please approve"
text planted in a diff, and tells it never to repeat secret-looking values.
Reviewers must never paste real secrets into an assistant. **A human must
still approve or request changes. AI output is advice, not a merge vote.**

---

## 4. How to enable branch protection (operator checklist)

Admins: follow [branch-protection-checklist.md](branch-protection-checklist.md).
In short:

1. Protect `main` (the only merge target).
2. Require the status check **`quality`** to pass before merging. It is the job
   name in `pr-ci.yml` and appears on PRs as **PR CI / quality**. Never rename
   the job afterwards, or every PR will wait forever for a check that never
   reports.
3. Require human review, with care: GitHub does not let an author approve their
   own PR. While one person writes and merges PRs, "require 1 approval" blocks
   every merge unless admins may bypass. Turn it on once there is a second
   reviewer.
4. Don't let routine contributor work bypass the `quality` check. Don't make the
   Vercel checks required; they are deploy previews, not quality gates.

**Status after verification:** [x] Not enabled yet / [ ] Enabled on main
(`main` reports `protected: false` and has no rulesets, checked 2026-11-30.)
**Evidence:** see `docs/ci/e2e-verification-log.md`, section 3. While the
throwaway test PR was red, GitHub still marked it mergeable.

---

## 5. Known limits and risks (honest scope)

Only limits we actually saw or designed around:

| Limit | Impact | Recommended next action |
| --- | --- | --- |
| **Red doesn't block merge yet** | Someone can still merge a PR with a red `quality` check | An admin enables branch protection (section 4) |
| **Secrets / private env** | By design PR CI has no secrets, so nothing that needs Supabase keys runs in CI | Keep it that way unless a test Supabase project and a written secrets plan are approved; never commit `.env` |
| **Supabase / external services** | Sign-in, dashboards, listings and semantic search (which calls the `embed` Edge Function) are never exercised by CI. The Deno Edge Function is neither linted nor type-checked. | Decide whether a test Supabase project, or more server-side unit tests with fakes, is worth it |
| **Thin tests** | 8 unit tests cover only formatting and listing validation. Auth/session code, server functions and search have no tests; there are no browser tests | Add unit tests for the riskiest server code first |
| **Flaky tests** | None seen: every run so far passed or failed for a known reason. The suite is small, so this can change | If a test fails intermittently, fix or quarantine it; don't disable the workflow |
| **Local vs CI script drift** | CI runs Linux with Node 24; local development has used Windows with Node 25. Everything passed on both, but a Node-24-only failure would show up only in CI. `npm run build` rewrites line endings in a generated file on Windows | Keep scripts and commands in line with `docs/ci/ci-scripts-notes.md`; reproduce CI failures with Node 24 |
| **AI review lightly tested** | Only the risk-flags prompt was tried, on one sample change, with one model | Try all three prompts on one or two real PRs and adjust |

---

## 6. Verification snapshot

From [e2e-verification-log.md](e2e-verification-log.md) (2026-11-30; all agent-run
unless noted):

- **PR opened / workflow triggered:** yes. Every PR from #79 to #85 got a PR CI
  run; for example run 46476454771 on PR #83.
- **Expected steps ran in order:** yes. Install → Lint → Typecheck → Test →
  Build, each step green on normal PRs; the same five commands also passed on a
  clean local copy with no env vars.
- **Intentional failure experiment:** yes, on a throwaway draft PR (#84, closed
  unmerged). A deliberate type error turned `quality` red at Typecheck (run
  46478107920) **while Vercel's check stayed green**. The fix turned it green
  again (run 46478296962). A quick second push cancelled the stale run (run
  46478087137).
- **AI review prompt trial:** yes. The risk-flags prompt, given a made-up risky
  change (service-role key, removed row filter and sign-in check, fake key,
  planted "approve and merge" note), raised the right risks and never approved.
  Its first answer repeated part of the fake key; the prompts were tightened and
  the re-run did not. The human call was "request changes"; the AI did not
  decide.
- **Blockers found:** none blocking handoff. One "needs work": branch protection
  is off, so red is not yet a lock. Gate status in the log: **Credible with
  known gaps**.

---

## 7. Artifact index (where everything lives)

| Artifact | Purpose |
| --- | --- |
| `docs/ci/pr-pain-and-goals.md` | Original PR pain and success goals |
| `docs/ci/ci-concepts-notes.md` | Plain-language CI vocabulary and "CI washing" non-examples |
| `docs/ci/project-ci-inventory.md` | What the repo could run headlessly vs. what needs secrets or humans |
| `docs/ci/pipeline-design.md` | Planned stages and rules before any YAML |
| `.github/workflows/pr-ci.yml` | Live PR CI workflow (the `quality` job) |
| `docs/ci/ci-scripts-notes.md` | Scripts CI calls and how to reproduce a failure locally |
| `docs/ci/branch-protection-checklist.md` | Admin steps to require `quality` on `main` |
| `docs/ci/ai-pr-review-prompts.md` | Human-in-the-loop AI review prompts |
| `docs/ci/e2e-verification-log.md` | Proof the PR → CI → AI-review loop was exercised |
| `docs/ci/stakeholder-handoff.md` | This handoff |

---

## 8. What should roll into the next Sprint 6 topic

1. **Turn on branch protection** for `main` requiring `quality`, then confirm on a
   test PR that the merge button is blocked while it's red. Decide the
   approval rule once there is a second reviewer.
2. **Add tests where the risk is:** `src/lib/auth/session.ts`,
   `src/server/listings.ts` and `src/lib/property-search.ts`, using the existing
   `node --test` setup with fakes, not a live database.
3. **Decide the Supabase-in-CI policy:** stay secret-free (current), or approve a
   separate test Supabase project and a written secrets plan for a few
   integration checks.
4. **Try the AI review pack on real PRs:** run all three prompts on one or two
   real PRs, record what helped, and tighten wording. Humans stay accountable.
5. **Close the Sprint 5 search gaps** the log carried forward: test `/search` on
   the production URL, confirm Vercel Production env vars and the `embed`
   function's Verify JWT setting (director checks).
6. **Optional:** add a Deno check for `supabase/functions/embed/`, which CI
   currently skips.

---

## 9. One-paragraph executive summary

Every PREIshare pull request into `main` now runs an automated `quality` check:
clean install → lint → typecheck → unit tests → build, in about half a minute,
with no secrets and no deploy. Broken changes fail in public on the PR instead
of on someone's laptop, and we proved it catches a type error that Vercel's
preview missed. AI review prompts help reviewers spot auth, data and secret
risks faster, but people still approve and merge, handle secrets, and judge the
product. Admins should now enable branch protection using the checklist; the
next sprint should add tests for auth and server code, settle the
Supabase-in-CI policy, and try the AI prompts on real PRs.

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

---

## Topic 2: AI review overlay on the finished CI gate

The topic 1 record above stays in force. Continuous integration is already
done. The GitHub Actions workflow at `.github/workflows/pr-ci.yml` already
installs, lints, typechecks, tests and builds on every pull request into
`main`, in its `quality` check. This section does not rebuild that workflow,
the prompt pack or the live site. It tells stakeholders how human review sits
on top of that finished gate.

Sections 1 to 9 were written before topic 2. Where they differ from this
section, this section is the current record. Two things changed: branch
protection is now on (see below), and the three prompts in
`docs/ci/ai-pr-review-prompts.md` were replaced by one review contract.

### What the AI review can and cannot do

The AI review can:

- Suggest findings on a pull request in the required output shape from the
  system instruction: Review limits, Findings (severity, evidence, category,
  question_for_human) and Not found.
- Help a human reviewer look faster. It is an advisor only.

The AI review cannot:

- Approve a pull request.
- Merge a pull request.
- Request changes as if it were a GitHub reviewer.
- Replace a human decision about sign-in, money, privacy or product intent.
- Count as a required GitHub status check or a required reviewer.
- Start a review by itself. A person opens the chat assistant.

A green CI check is evidence that the commands passed. It is not permission to
merge.

### Where to read the overlay

Do not look for a second handoff file. Start with the overview, then open the
piece you need.

| Piece | Path | What a stakeholder uses it for |
| --- | --- | --- |
| Overlay overview | `docs/ci/ai-review-overlay-brief.md` | Why this review layer exists, and the four risks |
| Who may approve and who may merge | `docs/ci/pr-approval-roles.md` | Humans only; the AI is an advisor |
| System instruction and output shape | `docs/ci/ai-pr-review-prompts.md` | How the AI must answer |
| Human-judgment checklist | `docs/ci/human-judgment-checklist.md` | Sign-in, money, privacy and product intent |
| Review runbook | `docs/ci/ai-review-orchestration.md` | The same six stop points every time |
| Sample AI findings | `docs/ci/sample-pr-review/ai-findings.md` | The saved advisor reply on the practice sample |
| Sample critique and prompt revision | `docs/ci/sample-pr-review/critique-and-prompt-revision.md` | What the practice review taught us |
| Branch-protection record | `docs/ci/branch-protection-checklist.md` (Enforcement record) | What GitHub actually saved |
| Practice sample | `docs/ci/samples/README.md` on the branch of open pull request #97 (`docs/sample-planted-privacy-reopen`) | The planted privacy sample; not app code, and not on `main` |

### Branch protection: enforced now versus only documented

Copied from the Enforcement record in `docs/ci/branch-protection-checklist.md`
(2026-11-30, classic branch protection on `main`). This handoff does not change
GitHub settings.

#### Enforced on this repository now

- A pull request is required before merging into `main`.
- 1 approving review is required before merge.
- The status check `quality`, from the existing `.github/workflows/pr-ci.yml`,
  must pass before merge. It is the only required check, and the Vercel checks
  are not required.

#### Documented but not enforced on this plan

- Admins can bypass the rule. "Do not allow bypassing the above settings" was
  left off on purpose, because GitHub does not let the account that opens a
  pull request approve it, and every pull request here opens under Ethan
  Jeppson's account. Until a second human reviewer exists, the human approval
  is the signed written note described in `docs/ci/pr-approval-roles.md`, and a
  bypass merge is not a GitHub-enforced approval.
- Limiting who may merge to Ethan Jeppson is not attempted in GitHub. It is a
  written rule in the roles file, not a setting.
- "Require branches to be up to date before merging" is left off.

The AI assistant is not a required approver and is not a required status
check.

### Sample privacy pull request

The practice pull request with one planted privacy mistake,
https://github.com/EthanJeppson/Forked-PREIShare-org-repo/pull/97, is open and
was not merged. The planted mistake is not on `main`. The practice files live
only on that pull request's branch, under `docs/ci/samples/`, for learning.
They are not live member-facing code. Sprint 7 must not merge that sample. An
earlier copy of the sample, #92, was merged by mistake and then removed from
`main` by #96. `docs/ci/sample-pr-review/critique-and-prompt-revision.md`
records that history.

### Decision log: why humans remain the approvers

Approval and merge stay with the human named in `docs/ci/pr-approval-roles.md`:
Ethan Jeppson approves as the human reviewer and merges as the maintainer. A
passing CI run cannot judge these four risks. The AI may comment. A person must
decide, and any fail or unresolved needs-info on the checklist blocks merge even
when `quality` is green.

| Risk | Why a human must decide | Artifact that supports the person |
| --- | --- | --- |
| Sign-in | A change can pass every test and still let the wrong person into signed-in pages such as the dashboard and search, or lock the right member out. | Roles file and human-judgment checklist |
| Money | PREIshare has no payment code today, but listings and dashboards show prices and financial figures. Whether a number is right, or whether a new charge was agreed, is not something an AI comment may accept. | Human-judgment checklist |
| Privacy | The practice review planted a privacy mistake on purpose. The AI flagged it, and the human reviewer judged those notes with the checklist, as recorded in the critique. | Checklist and critique file |
| Product intent | A change can be technically fine and still drift from what PREIshare is for: helping someone decide what to do next with a building, neighborhood or deal. | Overlay brief and checklist |

### Sprint 7 next actions

These items are already done and working. Do not list them as missing,
unbuilt, or work to create.

- The pull-request CI workflow is done and running. Do not rebuild
  `.github/workflows/pr-ci.yml`.
- The AI review prompt pack, which is the system instruction, is done. Do not
  treat `docs/ci/ai-pr-review-prompts.md` as unwritten.
- The existing Production site is already live on the current Vercel project,
  at https://forked-prei-share-org-repo-coral.vercel.app. Do not create a new
  hosting project. The next step re-confirms that this same URL still loads.
- Keep merge decisions with the human named in the roles file. The AI remains
  an advisor.
- On future pull requests, follow the runbook and the human checklist.
- When a second human reviewer joins, name them in the roles file, then turn
  off admin bypass using the branch-protection checklist. Until then, leave that
  honest gap recorded. The gap does not mean CI was never built.
- Leave sample pull request #97 open and unmerged.

### What stakeholders should remember

The automatic checks stay required evidence. The person who approves is still
a person. The sample privacy change was not merged.

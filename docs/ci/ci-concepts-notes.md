# CI concepts notes — PREIshare dashboard

Plain-language notes that connect the pains in
[pr-pain-and-goals.md](pr-pain-and-goals.md) to CI ideas, so later design and
agent steps use the same words. Concepts only: there is no workflow file here.

## In my own words

**Continuous integration (CI)**
CI means every proposed change gets the same automatic checks, run on a shared
machine instead of someone's laptop, before it is merged into `main`. For
PREIshare that means: when someone opens or updates a pull request, a clean
machine installs the project and runs typecheck and build, and reports the
result on the PR. The point is to find out early, and in the same way for
everyone, whether the change still works.

**Pipeline / workflow**
A pipeline is the recipe: an ordered list of steps that a machine follows the
same way every time. GitHub calls this recipe a "workflow". For PREIshare the
recipe we plan is: get the PR's code → install dependencies from the lockfile
(`npm ci`) → `npm run typecheck` → `npm run build`. If one step fails, the
steps after it don't run. People write and change the recipe; the machine only
follows it.

**Green check vs red X**
- **Green check:** every required step in the recipe passed. It means "this
  change installs, typechecks and builds." It is a signal that a person can
  start reviewing. It is **not** permission to merge without reading the change.
- **Red X:** at least one step failed. Don't merge. Open the log, see which step
  failed, fix it, push again, and wait for a fresh result.
- Today nothing on GitHub stops a merge, because `main` has no branch protection.
  So for now "don't merge on red" is a team rule. Making the check *required*
  is a later decision.

**Why every pull request (for PREIshare)**
Our pain doc says the checks only happen if the author remembers, only on their
own machine, and nothing stops a merge. If CI ran on only some PRs, the PRs it
skipped would have exactly those problems. If it ran only after merge, the
broken code would already be on `main`. Running the same recipe on every PR, on
every push to it, means every teammate and every reviewer sees the same answer
before anything lands.

## Pain → CI idea map

| Pain (from pr-pain-and-goals.md) | CI idea | Fully covered by CI? |
| --- | --- | --- |
| Install is only tested on the author's machine | A clean machine runs `npm ci` from the lockfile on every PR | Yes |
| Typecheck is manual and easy to skip; Vercel's build doesn't stop on type errors | `npm run typecheck` is a step in the recipe, so it can't be skipped | Yes |
| The only cloud run is a Vercel deploy preview, not a quality check | A separate CI workflow whose only job is checks, shown next to Vercel's | Yes |
| Nothing blocks a merge (`main` is unprotected) | CI runs *before* merge and shows red/green on the PR | Partly: CI shows the result, but only branch protection (a human decision) can make it block |
| No lint or test scripts exist | Add lint/test steps to the recipe once scripts exist | No: CI can only run scripts that exist. Adding them is a separate, approved decision |
| Reviewers redo "does it even typecheck?" | Reviewers read the check result instead of pulling the branch | Partly: saves the basic check; judging design and risk stays human |
| No written line between machine checks and human judgment | — | No: this is a human-review gap, covered by later steps (review prompt pack, handoff) |

## Non-examples ("CI washing") — not real CI

1. **Running `npm run build` only on my laptop.** It isn't shared: nobody else
   sees the result, and my machine may have packages or files that a clean
   install wouldn't.
2. **Counting the Vercel preview as our CI.** It builds the app so it can be
   deployed, but it never runs typecheck, so a type error can still get a green
   Vercel check.
3. **Merging because an AI review comment said "looks fine" while no checks
   ran.** An AI comment is an opinion that helps a human reviewer; it doesn't
   install, typecheck or build anything.
4. **A workflow file in `.github/workflows/` that never runs on pull
   requests** (for example, only when someone clicks "Run" by hand). The recipe
   exists, but it doesn't run when changes are proposed, so it proves nothing.
5. **Running checks only on `main` after merge.** The feedback arrives after the
   broken code is already on the shared branch.
6. **A workflow that "passes" even when a step fails** (for example, errors
   ignored, or a step that only prints a message). A green check that can't turn
   red isn't a check.

## What I will demand from later agent-written workflows (preview)

- Runs on pull requests, including new pushes to an open PR, not only by hand.
- Steps in a clear order: install (`npm ci`) → typecheck → build; lint and test
  only after those scripts are approved and added.
- Any failed step turns the check red. No ignored errors.
- Does not run `npm run typecheck:errors` (it is meant to fail).
- No secrets, no deploy, no automatic merge. Secrets and the merge decision stay
  with humans.

## Open questions for inventory/design steps

Already answered from the repo (2026-11-30):

- Package manager is **npm** (there is a `package-lock.json`; no pnpm).
- Scripts that exist: `dev`, `build`, `preview`, `typecheck`,
  `typecheck:errors`, `generate-routes`. No `lint`, no `test`.

Still open (a human decides):

- Which Node version should the CI machine use? (Locally we use Node 25.)
- Does `npm run build` need any environment variables to succeed on a clean
  machine? If so, which ones are safe to provide, given CI gets no secrets?
- Should the CI check become *required* on `main` (branch protection), and when?
- Do we add lint and/or test scripts in Sprint 6, and with which tools?

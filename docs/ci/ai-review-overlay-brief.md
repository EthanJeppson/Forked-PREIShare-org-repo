# PREIshare review overlay brief

This brief orients the Sprint 6 review-overlay topic. The automatic quality
gate from Topic 1 is already built and running on every pull request. This
topic adds a human layer on top of that gate; it does not rebuild the gate.

## Words we will use

- **Pull request:** A pull request is a proposal to change the shared
  PREIshare project; its changes are not part of the main copy until a person
  accepts them.
- **CI check:** The CI check is the automatic run GitHub Actions does on every
  pull request into `main`, which installs the project's packages, then lints,
  typechecks, tests and builds it, and a green check only means those commands
  passed.
- **Merge:** A merge is when a person accepts a pull request, so its changes
  become part of `main`, the main shared copy of the project.
- **Review comment:** A review comment is a note someone leaves on a pull
  request to point out a problem or ask a question, and it is neither an
  approval nor a merge.

A green CI check is evidence that the commands passed. It is not permission to
merge.

## What topic 1 already finished

These pieces are done and working. None of them is missing or future work.

- Existing workflow (do not create another): `.github/workflows/pr-ci.yml`.
  Its workflow is called "PR CI" and its single check is called `quality`.
- What that check already runs, in this order: install (`npm ci`), lint
  (`npm run lint`), typecheck (`npm run typecheck`), test (`npm run test`) and
  build (`npm run build`). The first step that fails turns the check red.
- Branch-protection notes already written:
  `docs/ci/branch-protection-checklist.md`. Branch protection is not turned on
  yet, so today a red check does not block the merge button by itself.
- Prompt pack already drafted: `docs/ci/ai-pr-review-prompts.md`. Later steps
  refine this same file; they do not create a prompt pack under a new name.
- Verification log already written: `docs/ci/e2e-verification-log.md`. It
  records that the pull request → CI → AI-review loop was tried and judged
  "Credible with known gaps."
- Stakeholder handoff already written: `docs/ci/stakeholder-handoff.md`. A
  later step will extend it.
- Hosting: PREIshare stays on its existing Vercel project and Production URL.
  This topic does not create a new hosting project.

## What this topic adds

This brief only names these pieces. Later steps will write them.

1. A clear statement of who may approve a pull request and who may merge it.
2. A constrained system instruction (the standing rules an AI reviewer gets
   before any task) with a required output shape, written later inside the
   existing `docs/ci/ai-pr-review-prompts.md`.
3. A human-judgment checklist for the things a green check cannot decide.
4. A practice review on a sample pull request.
5. An honest record of which branch-protection rules the repository's GitHub
   plan actually saved, written only after someone checks the real settings.

## What this topic will not rebuild

- No second workflow file under `.github/workflows/`.
- No second CI design and no second dashboard inventory.
- No second prompt-pack filename; the pack stays at
  `docs/ci/ai-pr-review-prompts.md`.
- No new hosting project.
- No claim that a green CI check is permission to merge.

## Risks a green check cannot decide

A change can pass every command and still do harm. These four risks need a
person.

- **Sign-in:** Only the right people should be able to log in and reach
  signed-in pages such as the dashboard and search, and a passing test cannot
  prove that a change kept the sign-in checks and session cookie working
  correctly.
- **Money:** PREIshare has no payment or checkout code today, but listings and
  dashboards show prices and financial figures, and a passing test cannot tell
  whether a change shows a wrong number or later adds a charge that nobody
  agreed to.
- **Privacy:** Member information, such as an email or another user's
  listings, must stay with only the people allowed to see it, and a change can
  pass every test while still leaking it to the wrong person.
- **Product intent:** A person has to judge whether the change still matches
  what PREIshare is for, which is helping someone decide what to do next with a
  building, neighborhood or deal, because no command can check purpose.

## Who is allowed to decide

- The AI may suggest findings in a review comment.
- The AI may not approve a pull request.
- The AI may not merge a pull request.
- A person approves. A person merges.

## How we will direct the agent

We work in one plan, draft and critique cycle: we list what the file must
contain, the agent drafts it, and we compare the draft to that list and send
at most one refine prompt that names any gap. From this step we keep only
`docs/ci/ai-review-overlay-brief.md`, and every other file, including
`.github/workflows/pr-ci.yml`, stays unchanged.

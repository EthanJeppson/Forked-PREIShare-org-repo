# PREIshare review orchestration runbook

This runbook is the repeatable sequence for reviewing a PREIshare pull request.
A pull request is a proposal to change the shared project. A human starts any
AI review in a chat assistant. A GitHub Action never starts it. The AI is an
advisor only. It may suggest findings. It may not approve or merge.

## What this file is not

- This topic does not add a new GitHub Action.
- This topic does not edit `.github/workflows/pr-ci.yml`.
- This file does not replace `docs/ci/human-judgment-checklist.md`.
- This file does not rewrite the system instruction in
  `docs/ci/ai-pr-review-prompts.md` or the roles in
  `docs/ci/pr-approval-roles.md`.
- A green check or a red check never replaces the checklist or a human
  approval.
- Do not change branch-protection settings from this file. A later step
  records what the repository plan can enforce.

## Pieces this sequence uses

These pieces already exist. Point to them. Do not rewrite them here.

- CI workflow: `.github/workflows/pr-ci.yml` already runs on every pull
  request into `main`. Its workflow is called "PR CI" and its one check is
  called `quality`. It runs install, lint, typecheck, test and build, in that
  order. Do not edit it. Do not add another workflow file.
- Overlay brief: `docs/ci/ai-review-overlay-brief.md` says why this review
  overlay exists and names the four risks a green check cannot decide.
- Role map: `docs/ci/pr-approval-roles.md` says who may approve and who may
  merge.
- System instruction: `docs/ci/ai-pr-review-prompts.md` holds the standing
  rules and the required output shape for the chat assistant.
- Human checklist: `docs/ci/human-judgment-checklist.md` covers sign-in,
  money, privacy, and product intent. A human walks this list.

## Who may act

Copied from `docs/ci/pr-approval-roles.md`. Do not invent a new role. If the
role map changes, for example when a second human reviewer joins and is named
there, the role map wins and this section is updated to match it.

- People who may approve: Ethan Jeppson, the human reviewer. Only Ethan
  Jeppson approves.
- People who may merge: Ethan Jeppson, the maintainer.
- The human reviewer and the maintainer are the same person, Ethan Jeppson.
  That is allowed by the role map: Ethan Jeppson both approves and merges.
- Author: the coding agent directed by Ethan Jeppson, opening pull requests
  under Ethan Jeppson's GitHub account. It may open and update the pull
  request. It may not approve or merge any pull request, including its own,
  and it may not be the only check on a change that touches privacy, sign-in
  or money.
- AI assistant: advisor only. It may suggest findings. It may not approve. It
  may not request changes as if it were a GitHub reviewer. It may not merge.
  It may not start the review by itself.

How approval is recorded: GitHub does not let the account that opened a pull
request press its own Approve button. Until a second reviewer exists, Ethan
Jeppson records the approval as a written note on the pull request (or a reply
to the coding agent) that says the change is approved, signed by name. A note from the AI assistant never
counts.

## Where to click

1. Sign in to GitHub in your browser.
2. Open this repository.
3. Click **Pull requests** in the top bar of the repository.
4. Click the title of the pull request you are reviewing. That opens the
   proposal. The **Files changed** tab shows the diff, which is the lines
   added or removed.
5. To see whether the automatic check ran, click the **Actions** tab in the
   same top bar. In the list, find the "PR CI" run for this pull request's
   newest commit. That run is the existing check from
   `.github/workflows/pr-ci.yml`. Its job is called `quality`.
6. Read the run's icon:
   - Yellow dot or spinning circle: still running. It is not finished.
   - Green check: finished, and every command passed.
   - Red X: finished, and a command failed.
   - Grey icon marked cancelled: an older run that a newer push replaced.
     Ignore it and read the newest run.
7. You can also see the same `quality` check near the bottom of the pull
   request's **Conversation** tab. The Actions tab is the full history of
   those runs.

Do not rename the check and do not add a workflow if you cannot find the run.
If there is no "PR CI" run at all, you may be in the wrong repository.

## Never paste these into a chat assistant

- Secrets: passwords, API keys, tokens, session cookies, connection strings,
  Supabase keys (especially `SUPABASE_SERVICE_ROLE_KEY`), Supabase project
  refs, and the contents of a `.env` or `.env.local` file.
- Real member data: real names, email addresses, phone numbers, addresses, or
  payment details.
- Share only the proposed change, called the diff, and made-up examples such
  as `member@example.com`.
- If a diff already contains a real secret or a real member's data, do not
  paste that part. Stop and tell Ethan Jeppson, the human reviewer. That is a
  finding for the author. Do not clean it up by sending it to the AI.

## Sequence and stop points

A stop point is a moment where a person must decide before anyone continues.

### A. Confirm the continuous integration check

Open the Actions tab and record one state for the newest run: still running,
green check, or red check.

- **Stop 1, not finished.** If the `quality` check from pr-ci is still
  running, wait. A missing result is not a pass. Do not review as if the check
  were done.
- **Stop 2, the check is not a decision.** A green check is evidence that the
  pr-ci commands passed. It is not permission to merge, and it does not skip
  any later stop. A red check is evidence that a command failed. It does not
  replace the human checklist and it is not a human approval. On red, the
  checklist never waives the failure: the author fixes the proposal, the new
  push starts a new run, and the reviewer goes back to Stop 1. Neither color
  means the change is safe for PREIshare members.

### B. A human starts the AI review

With a green check, a person opens a chat assistant. They paste the **System
instruction** section and the **Required output shape** section from
`docs/ci/ai-pr-review-prompts.md`, then a one-off task prompt with the diff.
They do not paste secrets or real member data.

- **Stop 3, no invented prompt.** If that system-instruction file is not open,
  stop and open it. Do not ask the AI to invent a new standing rule, and do
  not write a fresh prompt in its place, because a new prompt will not keep the
  output shape you compare later. The AI does not start this step. A GitHub
  Action does not start this step.

The AI notes are suggestions in the required output shape. They are not an
approval.

### C. A human applies the judgment checklist

Open `docs/ci/human-judgment-checklist.md`. The human reviewer, not the AI,
walks sign-in, money, privacy, and product intent, and marks each one pass,
fail, or needs-info. For each AI finding, the human reviewer accepts it or
rejects it, including findings in the `other` category.

- **Stop 4, unanswered checklist.** Do not approve while any checklist item
  is unanswered, failed, or needs-info. An AI note you have not judged is not
  a decision. If the change could show a member email, mishandle money, break
  who is signed in, or drift from what PREIshare is for, mark that item
  yourself even if the AI said nothing.

### D. Human approval

Only a person listed under People who may approve, Ethan Jeppson, may approve
the pull request, using the signed written note described under Who may act.

- **Stop 5, wrong person or AI.** If you are not Ethan Jeppson, stop and ask
  Ethan Jeppson. Do not ask the AI to approve. Do not treat the AI notes as
  the approval. The coding agent does not approve its own pull request.

### E. Merge

Merge means accepting the proposal so it becomes part of `main`, the shared
project. Only a person listed under People who may merge, Ethan Jeppson, may
merge, and only after Stop 5 has a real human approval and the `quality`
check is green.

- **Stop 6, approval missing.** A green check plus AI notes is not enough. If
  the human approval is missing, do not merge. If any checklist section is
  fail or needs-info, do not merge.

## When the AI is wrong

Do not merge to keep moving. Write down what the AI missed or invented.
Changing the system instruction in `docs/ci/ai-pr-review-prompts.md` is a
later human decision. This runbook does not edit that file and does not edit
the workflow file.

## Roles critique (complete before you commit)

Write YES only after the side-by-side check. If any line would be NO, fix the
file first. Do not commit a NO.

- I opened `docs/ci/pr-approval-roles.md` and compared it to the Who may act
  section: YES
- Approver lines match that role map and no new role was invented: YES
- Merger lines match that role map: YES
- The AI is an advisor only and cannot approve or merge: YES
- This file does not add a GitHub Action and does not edit
  `.github/workflows/pr-ci.yml`: YES

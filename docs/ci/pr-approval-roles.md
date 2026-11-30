# PREIshare pull request approval roles

This file is the PREIshare pull request role map. It says who may do each job
on a pull request. It follows `docs/ci/ai-review-overlay-brief.md`, which names
"who may approve a pull request, and who may merge it" as one of this topic's
additions. It does not start a new project or a second CI design. It does not
edit `.github/workflows/pr-ci.yml`. It does not rewrite the review prompt pack
in `docs/ci/ai-pr-review-prompts.md`.

## Two words, defined before the rules

**Approve** means a human has read the proposal and accepts it. Approve is a
review decision. It does not put the change into the shared project by itself.

**Merge** means a human combines the accepted proposal into the shared branch,
`main`, so the change becomes part of PREIshare for everyone.

Approve is not merge. A green `quality` check from the existing pr-ci workflow
is not approve, and it is not merge. It only shows that install, lint,
typecheck, test and build passed.

## The four roles

| Role | Who | May do | Must not do |
| --- | --- | --- | --- |
| Author | The coding agent directed by Ethan Jeppson, opening pull requests under Ethan Jeppson's GitHub account | Open the pull request and update it after feedback | Approve or merge any pull request, including its own; be the only check on a change that touches privacy, sign-in or money |
| Human reviewer | Ethan Jeppson, the director and reviewer named in `docs/ci/stakeholder-handoff.md` | Read the change, comment, approve, or request changes | Hand the approval to the AI assistant or to the coding agent |
| Maintainer | Ethan Jeppson, the director and reviewer named in `docs/ci/stakeholder-handoff.md` | Merge only after the human approval and a green `quality` check | Merge because an AI comment said the change looks fine |
| AI assistant | A chat assistant used as an advisor with `docs/ci/ai-pr-review-prompts.md` | Comment with suggested findings for the human reviewer | Approve, request changes as if it were a GitHub reviewer, or merge |

The human reviewer and the maintainer are the same person: Ethan Jeppson. Ethan
Jeppson is also the human who merges. Neither the AI assistant nor the coding
agent ever merges.

The author is a coding agent, not a person. That means Ethan Jeppson is always
a different party from the one who wrote the change, and Ethan Jeppson is the
only human who approves. When a second human reviewer joins, that person is
named here and approves changes that touch privacy, sign-in or money.

**How the approval is recorded.** The coding agent opens pull requests from
Ethan Jeppson's GitHub account. GitHub does not let the account that opened a
pull request press its own Approve button. Until a second reviewer exists,
Ethan Jeppson records the approval as a written note on the pull request (or a
reply to the coding agent) that says the change is approved, signed by name.
That note counts as approval only because a named human wrote it. A note from
the AI assistant never counts.

## What the AI assistant may and must not do

The AI assistant may comment. A comment is a note. A note is not a decision.

The AI assistant must not approve.

The AI assistant must not request changes as if it were a GitHub reviewer.

The AI assistant must not merge.

Request changes is an official GitHub review outcome that sends the proposal
back to the author. Only the human reviewer, Ethan Jeppson, may do that.

These bans hold for small or "low-risk" changes too. A one-line change that
shows a member's email to the wrong people is small, and it is still
unacceptable.

## Merge paths

Every allowed path ends with a named human. The AI assistant is never the last
actor.

1. The coding agent opens the pull request. The existing `quality` check runs
   and passes. Ethan Jeppson approves. Ethan Jeppson merges.
2. The `quality` check fails. The coding agent fixes the proposal. The check
   passes. Ethan Jeppson approves. Ethan Jeppson merges.
3. Ethan Jeppson requests changes. The coding agent updates the proposal. The
   `quality` check passes again. Ethan Jeppson approves. Ethan Jeppson merges.

**Forbidden path, not allowed:** the AI assistant comments that the change
looks fine, and the proposal is merged with no named human approval.

## Aligned with branch protection, not applied yet

This map agrees with `docs/ci/branch-protection-checklist.md`.

Intended gates, already described in that checklist, restated here in plain
language:

- The pr-ci check, named `quality`, should be required before merge.
- A human approval should be required before merge.

The checklist adds one caution this map follows. GitHub's "Require approvals"
setting would block every merge while one person both writes and merges pull
requests, so the checklist waits for a second reviewer before turning it on.
Until then, the human approval gate is this written rule, not a GitHub setting.

This document does not change GitHub settings. It does not turn branch
protection on or off. It does not edit `.github/workflows/pr-ci.yml`. A later
step records what the repository plan actually enforced.

## Accountability

If a bad change is merged, the person who answers is Ethan Jeppson, the
maintainer, after Ethan Jeppson approved it as the human reviewer. The AI
assistant does not answer for the merge, and neither does the coding agent.

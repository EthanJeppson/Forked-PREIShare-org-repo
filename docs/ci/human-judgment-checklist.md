# PREIshare human-judgment checklist

This checklist is the human gate for a PREIshare pull request. A pull request
is a proposal to change the shared project. A person marks this list after the
automatic check has run. The AI assistant may suggest notes. It may not mark
these outcomes, approve the pull request, or merge it.

Merge means accepting the proposal so its changes become part of `main`, the
main shared copy of PREIshare.

This file does not replace `.github/workflows/pr-ci.yml`. That workflow already
runs its own commands in the `quality` check. A green `quality` check is
required evidence that those commands passed. It is not permission to merge.

Roles come from `docs/ci/pr-approval-roles.md`:

- **Human reviewer:** Ethan Jeppson. Marks every outcome on this checklist and
  is the only one who may approve.
- **Maintainer:** Ethan Jeppson. Merges only after this checklist and a green
  `quality` check.
- **AI assistant:** advisor only. Its notes follow the output shape in
  `docs/ci/ai-pr-review-prompts.md`. This checklist is how the human reviewer
  accepts or rejects those notes. It is not a second copy of that prompt pack.

## How a human uses this file

1. Wait until the `quality` check has a result. If it is red, stop. This
   checklist never overrides a failed automatic check.
2. Read AI assistant notes only as suggestions. A note's `category` (sign-in,
   money, privacy, product intent, other) tells you which section to check;
   its `evidence` tells you where to look. A note in the `other` category
   (for example migrations, secrets or weakened CI) is still checked by the
   human reviewer: if it bears on sign-in, money, privacy or product intent,
   mark that section; if not, the human reviewer settles it before approving.
3. For each of the four sections, look at the evidence yourself, then mark
   exactly one outcome: pass, fail, or needs-info. Write one line saying what
   you looked at.
4. If any section is fail or needs-info, do not merge, even when `quality` is
   green.
5. Only the human reviewer named above approves, and only the maintainer named
   above merges. This checklist does not press Approve or Merge.

## Sign-in

### Risk in PREIshare terms

Sign-in is how a member proves who they are, so the dashboard shows that
member's own information. In PREIshare the session lives in an httpOnly cookie
named `sb-access-token` (`src/lib/auth/session.ts`). `/dashboard` sends anyone
without a session to `/login`, `/search` is for signed-in members only, and
`POST /api/properties/search` answers 401 without a session. The risk is that a
change lets the wrong person in, keeps someone signed in who should be signed
out, or shows one member another member's dashboard.

### Evidence a human needs

- The diff (the lines added or removed) for login, logout, the session cookie,
  route guards, or any API route.
- The signed-in page or API response the change affects, opened as a signed-out
  visitor and as a signed-in member, or the file that proves what each one gets.
- If no sign-in file changed, one line saying which new screens or routes read
  member data and that they still require a session.

An AI note that sign-in "looks fine" is not evidence.

### What the AI must not decide

The AI must not decide that sign-in is safe. It must not mark pass, fail, or
needs-info, and it must not approve or merge.

### Outcomes

- **pass:** The human reviewer read the diff and confirmed that only a
  signed-in member reaches signed-in pages and APIs, and only their own data.
- **fail:** The human reviewer found a page, route or API that lets the wrong
  person in, or shows another member's data. Fail blocks merge even when
  `quality` is green.
- **needs-info:** The human reviewer cannot tell who the change lets in or
  whose data it shows. This is not a pass. Do not merge until the missing fact
  is written down and this section is marked again.

## Money

### Risk in PREIshare terms

Money means any amount a member pays, owes, or sees. PREIshare has no payment,
checkout or refund code today, so the amounts in play are the prices and
financial figures that listings and dashboards show. The risk is a wrong
amount, an amount shown to or editable by the wrong member, or a new charge or
payment that nobody agreed to.

### Evidence a human needs

- The diff, searched for prices, amounts, balances, payments, refunds and
  financial-summary fields.
- The screen or file where a member would see that amount, with the expected
  value next to the shown value.
- If the change has no money words, one line naming the files opened and that
  none were found.

### What the AI must not decide

The AI must not decide that an amount is correct. It must not mark pass, fail,
or needs-info for money, and it must not approve or merge.

### Outcomes

- **pass:** The human reviewer found no money change, or found one and
  confirmed the amount and who can see or edit it.
- **fail:** The human reviewer found a wrong amount, a hidden money change, a
  new charge nobody approved, or the wrong member able to change an amount.
  Fail blocks merge even when `quality` is green.
- **needs-info:** The human reviewer sees money words but cannot tell what the
  amount should be or who can see it. This is not a pass. Do not merge until
  the missing fact is written down and this section is marked again.

## Privacy

### Risk in PREIshare terms

Privacy means keeping a member's private details away from people who should
not see them. In PREIshare that includes a member's email and another member's
own listings, which Row Level Security limits to their owner. The risk is a
leak: a private detail on a public page, in an error message, in a log, in a
search result, or in data a different member can open.

### Evidence a human needs

- The diff, read for email, phone, address, owner ids, and changes to queries,
  Supabase clients or Row Level Security policies.
- Where that detail would appear: a public page, an error, a log, a search
  result, or a screen only one member should see.
- One line from the human reviewer saying who is allowed to see that detail.

An AI note that privacy "looks fine" is not evidence. An AI finding is only a
hint about where to look.

### What the AI must not decide

The AI must not decide that a privacy risk is acceptable. It must not mark
pass, fail, or needs-info for privacy, and it must not approve or merge.

### Outcomes

- **pass:** The human reviewer read the diff and confirmed private member
  details reach only the people allowed to see them.
- **fail:** The human reviewer found a private detail, such as a member email
  or another member's listing, shown to the wrong people. Fail blocks merge
  even when every automatic command passed.
- **needs-info:** The human reviewer cannot tell who can see a private detail.
  This is not a pass. Do not merge until the audience is written down and this
  section is marked again.

## Product intent

### Risk in PREIshare terms

Product intent is what PREIshare is for and who it serves.
`docs/ci/ai-review-overlay-brief.md` states it: PREIshare is for "helping
someone decide what to do next with a building, neighborhood or deal." The
risk is drift: the change still builds and passes tests, but it serves a
different goal, a different audience, or a job the brief does not describe.

### Evidence a human needs

- The purpose sentence above, copied from the overlay brief. Do not invent a
  new purpose.
- The pull request description, compared with that sentence.
- The diff, checked for a new audience or a new job PREIshare was not meant to
  do.

### What the AI must not decide

The AI must not decide that a change matches product intent, and it must not
rewrite PREIshare's purpose to make a change fit. It must not mark pass, fail,
or needs-info, and it must not approve or merge.

### Outcomes

- **pass:** The human reviewer compared the change with the brief's purpose
  sentence, and the change still serves it.
- **fail:** The human reviewer found the change drifts from that purpose. Fail
  blocks merge even when `quality` is green.
- **needs-info:** The brief does not clearly cover this change, or the
  description does not say what member problem it solves. This is not a pass.
  A human stakeholder answers, the answer is written down, and this section is
  marked again before merge. The AI does not supply the purpose.

## Merge rule

- Any **fail** blocks merge, even when the `quality` check is green.
- Any **needs-info** blocks merge until the human reviewer records the missing
  fact and marks that section again.
- All four sections must be **pass**, and `quality` must be green, before the
  human reviewer may approve and the maintainer may merge.
- This checklist never lets the AI assistant mark an outcome, approve or merge.

## What this checklist does not do

This checklist does not repeat the commands that `.github/workflows/pr-ci.yml`
already runs in the `quality` check: install, lint, typecheck, test and build.
None of them is a human task here. If one fails, `quality` is red and this
checklist does not waive it. If all pass, this checklist still runs.

## Practice box (not the sample pull request)

The human reviewer fills this in with an imaginary change. It is practice, not
the sample pull request review a later step runs.

- Imaginary change: the public listing page prints the owner's email,
  member@example.com, under each listing. The `quality` check is green.
- Section marked: Privacy
- Outcome: fail
- Why a green `quality` check does not allow merge: every command in the
  `quality` check can pass while a private email is shown to people who
  should not see it. A privacy fail blocks merge, so the maintainer does not
  merge until the change is fixed and the section is marked again.

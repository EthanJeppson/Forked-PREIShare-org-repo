# Human review record: Saved Properties

This file is the human gate for the open Saved Properties pull request. It does not merge the pull request. It does not replace `docs/ci/human-judgment-checklist.md`, `docs/ci/pr-approval-roles.md`, or `docs/ci/ai-pr-review-prompts.md`. Those files were read and not edited. Sprint 6 sample reviews were not edited.

## Pull request

- Title or link: "Add Saved Properties shortlist", https://github.com/EthanJeppson/Forked-PREIShare-org-repo/pull/115
- Branch: feature/saved-properties (base: main)
- Date: 2026-11-30
- Changed files on the Files changed tab: `docs/saved-properties/demo-rehearsal.md`, `docs/saved-properties/pr-ci-run-log.md`, `docs/saved-properties/pr-description.md`
- pr-ci result copied from `docs/saved-properties/pr-ci-run-log.md`: green (overall pr-ci result: passed; install, typecheck, build, lint and test all passed)
- pr-ci run link: https://github.com/EthanJeppson/Forked-PREIShare-org-repo/actions/runs/46582550828 (run 46582550828, tested commit 088b09c)
- Green check is permission to merge: no
- Merged in this step: no

## Roles (from docs/ci/pr-approval-roles.md)

- Author: Ethan Jeppson, who directed the coding agent that wrote the change. `docs/ci/pr-approval-roles.md` lists the coding agent as the author.
- Human reviewer: Ethan Jeppson
- Maintainer: Ethan Jeppson
- AI assistant: advisor only. Cannot approve. Cannot merge. Cannot declare PREIshare safe.
- Reviewer and maintainer are the same person: yes. Ethan Jeppson reviews and merges, as written in `docs/ci/pr-approval-roles.md`.
- Privacy is touched, so the author is not the only human on the privacy outcome: yes. Alyssa Jeppson, a coworker and a different person from the author, checked privacy on 2026-12-01.

## AI suggested — not a decision

A chat assistant given the system instruction and required output shape from `docs/ci/ai-pr-review-prompts.md`, plus the changed files above. Its reply is copied with its headings. No EXAMPLE_ONLY sample lines are used as findings.

### Review limits

- role: advisor only
- can_approve: no
- can_merge: no
- can_declare_preishare_safe: no

### Findings

Finding 1

- severity: high
- evidence: the Files changed tab for PR #115 lists only `docs/saved-properties/demo-rehearsal.md`, `pr-ci-run-log.md` and `pr-description.md`. None of `supabase/migrations/20260415000000_saved_properties.sql`, `src/routes/saved.tsx` or `src/server/saved-properties.ts` is in this diff.
- category: privacy
- question_for_human: The code that keeps each investor's shortlist private isn't in this pull request's diff. Did a human review that code anywhere, for example on #114 or by opening those files on `main`, and what did they check?

Finding 2

- severity: medium
- evidence: `docs/saved-properties/pr-description.md`: "The live two-account test against the database is still **NOT RUN**", and its rehearsal table says "investor-b did not see investor-a's saves" from a local browser check only.
- category: privacy
- question_for_human: Is one local browser check, with no direct database test, enough for you to mark privacy, or does privacy stay needs-info until a second person checks?

Finding 3

- severity: medium
- evidence: `docs/saved-properties/pr-description.md`: "Status: this proposal is not opened yet. Not merged." Its "User-visible change" section lists `src/routes/saved.tsx`, `SavePropertyButton.tsx` and others, none of which this PR changes.
- category: product intent
- question_for_human: The body describes a shortlist change that this PR's diff doesn't contain, and it says "not opened" on an open PR. Do you accept that as the description of what this PR actually changes?

### Not found

- category: sign-in · result: not-found · note: No file in the diff changes sign-in code, routes or the session cookie. The diff is three markdown files.
- category: money · result: not-found · note: No prices, charges or payment code appear in the three changed docs.
- category: other · result: not-found · note: No workflow file, migration, `.env` value, key or renamed `quality` check appears in the diff. The `quality` result I was given, from `pr-ci-run-log.md`, is passed (run 46582550828).

Advisory only. A human reviewer decides.

## Human disposition of AI notes

Written by Ethan Jeppson, not the assistant.

- Finding 1: rejected, not an issue. Human reason: I reviewed the shortlist code and merged #114 after deeming it OK. For this review I also opened `src/routes/saved.tsx`, `src/server/saved-properties.ts` and the `saved_properties` migration on `main`.
- Finding 2: rejected, not an issue. Human reason: I ran the two-account test (investor-a and investor-b); investor-b did not see investor-a's saves, as recorded in `docs/saved-properties/demo-rehearsal.md`. Privacy still stays needs-info below, because no second human has checked it.
- Finding 3: rejected, not an issue. Human reason: I merged #114 but not #115 yet, so #115 is still an unmerged proposal; its body is the proposal text from `docs/saved-properties/pr-description.md`.

## Human outcomes

Marked by: Ethan Jeppson. Exactly one outcome per section: pass, fail, or needs-info.

### Sign-in

- Outcome: pass
- What I opened: the PR #115 Files changed tab, `src/routes/saved.tsx` and `src/server/saved-properties.ts`
- Whose data a signed-in investor should see: only their own shortlist

### Money

- Outcome: pass
- What I opened: the PR #115 Files changed tab
- Money words found: none

### Privacy

- Outcome: pass (changed from needs-info on 2026-12-01, after a second human checked)
- Human statement: another investor must not see this shortlist
- What I opened: the `saved_properties` migration (`supabase/migrations/20260415000000_saved_properties.sql`), the `/saved` route (`src/routes/saved.tsx`) and `src/server/saved-properties.ts`
- Who may see a row: the signed-in investor who owns it, not a different investor
- Second human who checked this: Alyssa Jeppson (coworker), on 2026-12-01. Her outcome: pass. What she checked, as reported by Ethan Jeppson: everything Ethan had, meaning the PR #115 Files changed tab, `src/routes/saved.tsx`, `src/server/saved-properties.ts`, the `saved_properties` migration, the feature brief, and the two-account rehearsal in `docs/saved-properties/demo-rehearsal.md`.
- First marked needs-info by Ethan Jeppson on 2026-11-30, because no second human had checked it then.
- AI "looks fine" used as evidence: no

### Product intent

- Outcome: pass
- This change is still the private Saved Properties shortlist, not a new product: yes. I compared it against `docs/saved-properties/feature-brief.md`, where a signed-in investor saves properties, opens a private `/saved` page and sees More like this.

## Scope (human)

- Recreated the properties table: no
- Added a second CI workflow: no
- Created a new hosting project: no
- Replaced an existing route or wrote a second pr-ci workflow: no. The #115 diff is three docs files under `docs/saved-properties/`.

## Gate result

- Any section fail or needs-info: no (sign-in pass, money pass, privacy pass, product intent pass)
- Ready for the later merge step: yes. pr-ci is green (see `docs/saved-properties/pr-ci-run-log.md`), every section is pass, and a second human, Alyssa Jeppson, checked privacy. Updated 2026-12-01. On 2026-11-30 this said "no", because privacy was needs-info.
- Review complete: yes, on 2026-12-01. Reviewer: Ethan Jeppson. Second privacy reviewer: Alyssa Jeppson.
- Merge clicked in this step: no

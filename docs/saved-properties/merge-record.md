# Saved Properties merge record

This file is the receipt for moving Saved Properties from the side branch onto main. It does not turn on branch protection. It does not deploy the site. It does not replace the pull request on GitHub.

## Sources I read before deciding

- docs/ci/branch-protection-checklist.md
- docs/saved-properties/human-review-record.md
- docs/saved-properties/pr-ci-run-log.md
- docs/saved-properties/pr-description.md

I did not ask an AI assistant to approve or merge. The coding agent drafted this file and read GitHub's records with `gh`. It did not approve, merge, or change any setting.

## Branch protection on main

- Date I checked the checklist and GitHub: 2026-12-01
- GitHub user: EthanJeppson (Ethan Jeppson)
- Could I change Settings on this repo: yes (admin)
- What the enforcement record says is actually saved for main: classic branch protection on `main`, saved on 2026-11-30, with three rules: require a pull request before merging, 1 approving review, and the required status check `quality`. Force pushes and branch deletion are not allowed. Admins can bypass, and who may merge is not limited by GitHub (`docs/ci/branch-protection-checklist.md`, "Enforcement record").
- Required status check name the checklist tried to require, from the existing workflow .github/workflows/pr-ci.yml, not a new workflow: `quality`
- If I could not change settings, the maintainer must confirm: not needed for settings access, since I am an admin. One gap remains for the maintainer to confirm: on 2026-12-01 a read-only `gh api` check of `main`'s protection showed `quality` still required, but **0** required approving reviews, not the 1 the enforcement record says was saved. That is why GitHub showed pull request #115 as mergeable without an Approve click. I did not change the setting.

Writing this file does not turn a rule on. A rule that did not save is not enforced.

## Gate 1 — existing pr-ci check

- Pull request: #115, https://github.com/EthanJeppson/Forked-PREIShare-org-repo/pull/115 ("Add Saved Properties shortlist")
- Head branch: feature/saved-properties
- Base branch: main
- Result on the latest commit before I clicked Merge: green
- Run URL from GitHub: https://github.com/EthanJeppson/Forked-PREIShare-org-repo/actions/runs/46595124245. This is the newest run, after the review-record update. It is newer than the runs in `docs/saved-properties/pr-ci-run-log.md` (46582550828 on 088b09c, 46582675007 on 204b96e, and 46582760919 on a124a25), which all also passed. Install, lint, typecheck, test and build all passed.
- Commit id that the green check covered: 9fc93b9bc68ab553938d988226b2ed6c73d9bb9e (the head of #115 when it merged)
- I merged while pr-ci was red or not run: no

## Gate 2 — human review

- Was docs/saved-properties/human-review-record.md complete before merge: yes. It was updated on 2026-12-01 in commit 9fc93b9, which is part of #115 and covered by the green run above.
- Human reviewer name, a person and not an AI tool: Ethan Jeppson. Second privacy reviewer: Alyssa Jeppson.
- Review date: 2026-11-30 (sign-in, money and product intent pass; privacy needs-info), then 2026-12-01 (privacy pass by Alyssa Jeppson)
- Open blockers at merge time: none. All four sections were pass.

## Merge decision

- Both gates passed: yes
- I clicked Merge: yes (merged by EthanJeppson on GitHub)
- If I did not merge, the gate that failed and why I stopped: not applicable
- Merge method GitHub showed: merge commit
- Merge commit id GitHub showed after merge: 1125563dd0565629493ade00f0b060a2e811d1b2
- If squash or rebase created a different id than the commit pr-ci checked, both ids: not squash or rebase. The merge commit 1125563 has two parents: 1fcb661 (the previous `main`) and 9fc93b9 (the commit pr-ci checked). 9fc93b9 itself is now in `main`'s history unchanged.
- Date and time merged: 2026-12-01 07:04:09 UTC
- How this receipt reached the repo: follow-up docs pull request #116 (https://github.com/EthanJeppson/Forked-PREIShare-org-repo/pull/116) from branch `docs/saved-properties-merge-record`, cut from the updated `main`. It was not pushed directly to `main`. The feature merged in the Saved Properties pull request #115. This receipt arrived in the follow-up pull request, which is not a second feature.

The Saved Properties feature code itself first reached `main` through pull request #114 on 2026-11-30. Pull request #115 carried the delivery documents (rehearsal fix, pull request description, pr-ci run log, human review record).

## What this step did not do

- Did not create a new Vercel project or treat a Preview URL as the ship.
- Did not add a second workflow beside .github/workflows/pr-ci.yml.
- Did not rebuild the shortlist, the properties table, or pgvector.
- Did not paste secrets, keys, or passwords.
- Did not check the Production URL. That is the next step. This merge is not proof the live site works.

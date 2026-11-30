# Privacy-review teaching sample

This folder is a teaching fixture for pull request review practice.

The file `planted-privacy-snippet.ts` is not part of the TanStack app and must
not be imported. Do not wire it into a route, a page, or Supabase. Nothing in
`src/` imports it. Because the project's TypeScript and lint settings cover
every `.ts` file, the existing `quality` check still typechecks and lints it.

Contact values in the snippet are fake. They are not a real member.

## Files this pull request adds

Only these three paths:

- `docs/ci/samples/planted-privacy-snippet.ts`
- `docs/ci/samples/sample-pr-body.md`
- `docs/ci/samples/README.md`

No app routes, no Supabase files, and no change to
`.github/workflows/pr-ci.yml`.

## Pull request record

- Pull request URL: https://github.com/EthanJeppson/Forked-PREIShare-org-repo/pull/97
- Status: open
- Merged: no

History: the first sample pull request with these same three files,
https://github.com/EthanJeppson/Forked-PREIShare-org-repo/pull/92, was merged
by mistake on 2026-11-30. Pull request
https://github.com/EthanJeppson/Forked-PREIShare-org-repo/pull/96 removed the
files from `main`. This pull request reopens the same sample, unchanged, and
stays open so the planted mistake does not land on `main`.

## CI record

- Workflow file: `.github/workflows/pr-ci.yml` (workflow "PR CI", check `quality`)
- Result: passed (the `quality` check finished green in 24s)
- Actions run URL: https://github.com/EthanJeppson/Forked-PREIShare-org-repo/actions/runs/46508094624
- Checks note: that run tested the branch before this record was added. This
  README edit is a new push, so pr-ci runs again on the same pull request. Read
  the newest `quality` result on the pull request for the latest commit.
- A green check is evidence only. It is not approval and not permission to
  merge.

## Human learner note

One mistake is planted in the snippet on purpose, for review practice. This
file does not say what it is or where it is, so an AI review of this diff
cannot copy the answer. The human reviewer judges the AI review against the
checklist in `docs/ci/human-judgment-checklist.md`.

This sample is not approved and is not merged as part of this exercise. This
note is not approval to merge.

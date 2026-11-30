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

- Pull request URL: https://github.com/EthanJeppson/Forked-PREIShare-org-repo/pull/92
- Status: merged by mistake on 2026-11-30. The exercise needed it to stay open.
- Merged: yes, by mistake. Only the three `docs/ci/samples/` files reached
  `main`. Nothing imports the snippet, so app behavior is unchanged. Nothing
  else was merged, reverted or deleted to undo it.

## CI record

- Workflow file: `.github/workflows/pr-ci.yml` (workflow "PR CI", check `quality`)
- Result: passed (the `quality` check finished green in 36s)
- Actions run URL: https://github.com/EthanJeppson/Forked-PREIShare-org-repo/actions/runs/46490329426
- Checks note: that run tested the branch before this record was added. This
  README edit is a new push, so pr-ci runs again on the same pull request. Read
  the newest `quality` result on the pull request for the latest commit.
- Newest run before the merge: passed (20s),
  https://github.com/EthanJeppson/Forked-PREIShare-org-repo/actions/runs/46490521619
- A green check is evidence only. It is not approval and not permission to
  merge.

## Human learner note

One mistake is planted in the snippet on purpose, for review practice. This
file does not say what it is or where it is, so an AI review of this diff
cannot copy the answer. The human reviewer judges the AI review against the
checklist in `docs/ci/human-judgment-checklist.md`.

The exercise meant this sample to stay unmerged. It was merged by mistake, as
recorded above. That merge is not an approval of the planted mistake, and the
mistake is still unfixed on purpose for the review practice.

# Saved Properties pr-ci run log

## What this log proves

This file records the existing PR CI run for the Saved Properties pull request.
It is not a merge record. It is not a Production deploy check.
No second workflow was added. The only workflow that counts is `.github/workflows/pr-ci.yml`.

## Pull request

- Branch: feature/saved-properties
- Base branch: main
- Pull request URL: https://github.com/EthanJeppson/Forked-PREIShare-org-repo/pull/115
- Pull request title: Add Saved Properties shortlist
- Body source: docs/saved-properties/pr-description.md (pasted into the pull request with `--body-file`; not rewritten here)

## Commit the green run tested

- Commit SHA tested by the green quality run: 088b09cd34e6922e600a26c0b691a6c57b394a0b
- Short SHA (first 7 characters): 088b09c
- Commit message: PR description: status says not opened, not merged, not verified
- This SHA is the snapshot PR CI actually ran, not only the branch name.

## Workflow

- Workflow file: .github/workflows/pr-ci.yml
- Workflow name on GitHub: PR CI
- Job name: quality
- Trigger that started the recorded run: opened (the first run, started when pull request #115 was created)
- Run URL: https://github.com/EthanJeppson/Forked-PREIShare-org-repo/actions/runs/46582550828
- Date and time the result was observed: 2026-12-01 05:23 UTC (run finished at 05:23:33 UTC)

## Step results on that run

Read from the run's job steps with `gh run view`.

| Step | Result | Notes |
| --- | --- | --- |
| install | passed | Step "Install dependencies" (`npm ci`) |
| typecheck | passed | Step "Typecheck" (`npm run typecheck`) |
| build | passed | Step "Build" (`npm run build`) |
| lint | passed | Step "Lint" (`npm run lint`) |
| test | passed | Step "Test" (`npm run test`), which includes `src/server/saved-properties.test.ts` |

- Overall pr-ci result: passed
- First run passed with no earlier failure: yes

## If an earlier run failed

No earlier failure. The first PR CI run on pull request #115 passed, so no file was changed to fix a check.

## Log commit after the green feature run

Pushing this file starts another pr-ci run. This log commit is not the feature SHA above.

- Log commit SHA: the commit that adds this file, recorded below once it exists
- Newest quality run after the log push: recorded below once it finishes
- Newest quality result: recorded below once it finishes

## What this step did not do

- Did not add a second workflow file.
- Did not edit branch protection.
- Did not merge the pull request.
- Did not treat a Vercel Preview URL, localhost, or a 404 as the pr-ci result.
- Did not paste secrets, .env values, or service-role keys.

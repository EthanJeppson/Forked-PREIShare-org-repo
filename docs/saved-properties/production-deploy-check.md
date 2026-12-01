# Production deploy check — merge reached the existing Hobby project

Date: 2026-12-01
Checked after the merge to main: yes. Pull request #115 merged as commit `1125563` at 2026-12-01 07:04:09 UTC (see `docs/saved-properties/merge-record.md`).

Results are labelled **director-reported** (seen by Ethan Jeppson in the Vercel dashboard or browser) or **agent-run** (read by the coding agent with `gh` and `curl`).

## Files I read

- docs/vercel-hobby-setup.md
- docs/saved-properties/production-readiness.md
- docs/saved-properties/merge-record.md (on the follow-up docs pull request #116 at the time of this check)

## Same project

- Host: the existing Vercel Hobby project from docs/vercel-hobby-setup.md
- Plan: Hobby (free). No new Vercel project. No new GitHub repository.
- Production branch for this project: main
- Created a second hosting project for this check: no

## Stable Production URL

- Production URL: https://forked-prei-share-org-repo-coral.vercel.app/
- Copied from docs/vercel-hobby-setup.md: yes (also confirmed by the director)
- This address has no branch name and no long git hash: yes
- Used localhost as proof: no
- Used a Vercel dashboard URL as the site address: no

## URLs I did not accept

- Git-hash URL I saw: `forked-prei-share-org-repo-m5cqk7vvn-ethan-j.vercel.app`. It is the unique link of the Production deployment below, as reported in GitHub's deployment record (agent-run).
- Accepted a Preview URL as proof: no
- Accepted a git-hash deployment URL as proof: no
- Why: only the stable Production URL is the sponsor's site.

## Deployment from the merge

- Merge commit from docs/saved-properties/merge-record.md: 1125563dd0565629493ade00f0b060a2e811d1b2
- Production deployment, as named in the Vercel dashboard: "Merge pull request #115 from EthanJeppson/feature/saved-properties" (director-reported). GitHub deployment id 8188722440, created 2026-12-01 07:04:24 UTC, state success (agent-run).
- Deployment git commit: 1125563 (director-reported in the Vercel dashboard; the same commit in GitHub's deployment record, agent-run)
- Merge commit and deployment commit match: yes
- Deployment target: Production
- Source branch: main (director-reported)
- This deployment is a Preview deployment: no

## Live check

- Final HTTP status on the stable Production URL, after following redirects only on this same host: 200 (agent-run, `curl -s -o /dev/null -w "%{http_code}" -L`, 2026-12-01). The first response was already 200, with no redirect. `/login` also returned 200.
- Wrote "below 500" or "not a 5xx" as success: no
- What rendered: the existing PREIshare app home page, served by Vercel (agent-run read of the page). Its title is "TanStack Start Starter", the shared header has Home, About and Docs, and the page shows "TanStack Start Base Template" and the "Open investor dashboard" link. This is the app's home page, not a host 404 page.
- Saw the PREIshare app (not a host 404 / NOT_FOUND page): yes
- 404 or NOT_FOUND on the first check: no
- If no 404 happened: not applicable. First check was HTTP 200 and the app rendered. I did not create a new project and did not set outputDirectory to dist. I did not change the server adapter in `vite.config.ts`.
- A build log that says Ready does not override a live 404: acknowledged

## Secrets

- This file has no API keys, service-role keys, tokens, cookies, or .env values.

## Not claimed here

- Environment-variable names are not checked in this note.
- Saved Properties behavior on /saved is not checked in this note.
- This note only shows that the merge commit is the Production deployment on the existing Hobby project and that the stable URL returns HTTP 200 and renders the app.

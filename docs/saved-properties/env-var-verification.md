# Environment variable name check — Saved Properties

This file records **names only**. It does not contain secret values, pasted keys, or connection strings.

Date: 2026-12-01. Production presence was read by Ethan Jeppson in the Vercel dashboard (director-reported). File and code reads are agent-run.

Compared:

- `.env.example` (names only; placeholders were not copied)
- `docs/setup/supabase-env-checklist.md`
- `docs/env-var-checklist.md`
- Existing Vercel Hobby project named in `docs/saved-properties/production-deploy-check.md` (the one Sprint 1 project; Production deploys from `main`)
- Production URL named in that same deploy check, `https://forked-prei-share-org-repo-coral.vercel.app/` (not a Preview URL, not localhost)

No new Vercel project was created. No new Supabase project was created. No name was added or changed in the dashboard during this check.

## Name presence on the existing Production environment

| Name | In .env.example | In docs/setup/supabase-env-checklist.md | In docs/env-var-checklist.md | On existing Vercel Production | Ship count |
| --- | --- | --- | --- | --- | --- |
| VITE_SUPABASE_URL | yes | yes | yes | present | present (set for Production, not Preview-only) |
| VITE_SUPABASE_ANON_KEY | yes | yes | yes | present | present (set for Production, not Preview-only) |
| SUPABASE_URL | yes | yes | yes | present | present (set for Production, not Preview-only) |
| SUPABASE_SERVICE_ROLE_KEY | yes | yes | yes | present | present (set for Production, not Preview-only) |

Extra names from the checklists, if any (names only): none to set. `docs/env-var-checklist.md` mentions `VITE_SUPABASE_SERVICE_ROLE_KEY` only as a name that must never exist, because Vite would put it in the browser bundle. It is not a setting.

Which code reads each name (agent-run search of `src/`):

- `VITE_SUPABASE_URL`: `src/lib/supabase.client.ts`
- `VITE_SUPABASE_ANON_KEY`: `src/lib/supabase.client.ts` and `src/lib/supabase.server.ts`
- `SUPABASE_URL`: `src/lib/supabase.server.ts`
- `SUPABASE_SERVICE_ROLE_KEY`: no code reads it

Values copied into this file: none.

## What a missing name would break

One plain sentence per name. No values.

- If `VITE_SUPABASE_URL` is missing on Production: the browser cannot find the existing Supabase project, so sign-in fails and `/saved` cannot load that investor's shortlist.
- If `VITE_SUPABASE_ANON_KEY` is missing on Production: the browser client cannot make Row Level Security requests, so sign-in and saved-property reads fail. The server client in `src/lib/supabase.server.ts` also uses this name, so server functions that list, save or remove saved rows would fail too.
- If `SUPABASE_URL` is missing on Production: server code that reads this unprefixed name cannot reach Supabase (`src/lib/supabase.server.ts` stops with "Missing SUPABASE_URL or VITE_SUPABASE_ANON_KEY"), so server functions that list or change saved rows can fail even when the browser name is set.
- If `SUPABASE_SERVICE_ROLE_KEY` is missing on Production: only server paths that read this name break, and today no code reads it, so nothing in sign-in or Saved Properties would break. This name must not gain a `VITE_` prefix, because that prefix would send a key that bypasses Row Level Security to the browser.

Note for the maintainer: `SUPABASE_SERVICE_ROLE_KEY` is present on Production even though no code reads it. It stays server-only with no `VITE_` prefix. Whether to keep an unused bypass key in the host is a decision for the maintainer, and this check does not change it.

## Agent correction log

- Agent invented a secret value or example key: no
- Agent suggested a new Vercel or Supabase project: no
- Preview-only names treated as missing for Production: yes. That was the rule used, and all four names were reported as set for Production, so none was Preview-only.
- Service role key kept without a VITE_ prefix: yes

## Not claimed here

- This file checks names, not values. It does not prove the values are correct.
- It does not prove `/saved` works on Production. Adding or keeping a name does not by itself update the already-built site. The live click-through is the next step.

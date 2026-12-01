# Environment variable name check — Saved Properties

This file records **names only**. It does not contain secret values, pasted keys, or connection strings.

Date: 2026-12-01. Production presence was read by Ethan Jeppson in the Vercel dashboard (director-reported). File and code reads are agent-run.

**Correction, 2026-12-01.** The first version of this file said all four names were present on Production. That was wrong. When the director re-checked the existing project's Settings → Environment Variables later the same day, **no** environment variables were set. The first live check on Production failed with "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY" (see `docs/saved-properties/production-verification.md`). The director then added three names for Production in the dashboard and redeployed. The table below shows both readings.

Compared:

- `.env.example` (names only; placeholders were not copied)
- `docs/setup/supabase-env-checklist.md`
- `docs/env-var-checklist.md`
- Existing Vercel Hobby project named in `docs/saved-properties/production-deploy-check.md` (the one Sprint 1 project; Production deploys from `main`)
- Production URL named in that same deploy check, `https://forked-prei-share-org-repo-coral.vercel.app/` (not a Preview URL, not localhost)

No new Vercel project was created. No new Supabase project was created. Three names were added to the existing project's Production environment on 2026-12-01, after the re-check. Their values were typed only into the dashboard.

## Name presence on the existing Production environment

The file columns are agent-run reads of each file. The Production columns are director-reported from the Vercel dashboard.

| Name | In .env.example | In docs/setup/supabase-env-checklist.md | In docs/env-var-checklist.md | On existing Vercel Production (re-check, 2026-12-01) | Ship count (after the fix, 2026-12-01) |
| --- | --- | --- | --- | --- | --- |
| VITE_SUPABASE_URL | yes | yes | yes | missing | present: added for Production, then redeployed |
| VITE_SUPABASE_ANON_KEY | yes | yes | yes | missing | present: added for Production, then redeployed |
| SUPABASE_URL | yes | yes | yes | missing | present: added for Production, then redeployed |
| SUPABASE_SERVICE_ROLE_KEY | yes | yes | yes | missing | missing, on purpose: no code reads it, so it was not added |

The first version of this table said "present" in every Production cell. That reading was wrong and is replaced by the re-check above.

Agent-run check after the redeploy: the Production sign-in code (`/assets/supabase.client-C4iZ7u9c.js`) now contains the Supabase project address and has no `service_role` reference. The earlier build (`/assets/supabase.client-Cw4wRj3C.js`) had no address.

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

Note for the maintainer: `SUPABASE_SERVICE_ROLE_KEY` is not set on Production, and no code reads it, so it was left out on purpose. If code ever needs it, it must be server-only, with no `VITE_` prefix, and approved first. (The first version of this note said the key was present on Production. That came from the same wrong reading.)

What actually broke when names were missing (2026-12-01): sign-in on Production showed "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY". Adding the names alone did not fix it. The site had to be redeployed, because `VITE_` values are written into the code when the site is built.

## Agent correction log

- Agent invented a secret value or example key: no
- Agent suggested a new Vercel or Supabase project: no
- Preview-only names treated as missing for Production: yes. That was the rule used. On the re-check, no names were set at all, for Production or Preview.
- First reading of the dashboard was wrong: yes. It was corrected on 2026-12-01 after the live sign-in failure, without removing the record that it happened.
- Service role key kept without a VITE_ prefix: yes

## Not claimed here

- This file checks names, not values. It does not prove the values are correct.
- It does not prove `/saved` works on Production. Adding or keeping a name does not by itself update the already-built site. The live click-through is recorded in `docs/saved-properties/production-verification.md`.

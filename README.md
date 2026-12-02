# PREIshare

PREIshare is a real-estate intelligence app. It turns property facts into a picture an investor can use to decide what to do next with a building, a neighborhood or a deal.

**Live app:** https://forked-prei-share-org-repo-coral.vercel.app/ (the Vercel Hobby Production deployment of `main`)

Built over seven sprints with TanStack Start, React, TypeScript, Supabase (Postgres with Row Level Security) and pgvector.

## What it does

| Feature | Where | How it works |
| --- | --- | --- |
| Sign up and log in | `/auth/signup`, `/login` | Supabase Auth in the browser. The server keeps the access token in an httpOnly cookie and checks it with Supabase on every guarded page. |
| Search by meaning | `/search` | The query is embedded with gte-small (384 numbers) by a Supabase Edge Function. The `match_properties` SQL function ranks the sample listings by cosine similarity with pgvector. |
| Private shortlist | Save on `/search`, list on `/saved` | Rows go into `saved_properties`. Row Level Security limits each signed-in investor to their own rows; the server never accepts a user id from the browser. |
| More like this | Under each row on `/saved` | Reuses the same search helper with the saved listing's text. Each suggestion opens in place with its price, description and a Save button. |
| Sponsor listings | `/dashboard/properties` | Sponsors create and see only their own `property_listings`, validated with Zod and protected by RLS. |
| Investor dashboard | `/dashboard` (Overview, Portfolio, Deals, Profile) | A shared frame (header, sidebar, mobile menu) around pages that still show **mock data**. |

The listings in search are made-up demo data (`data/sample-properties.json`), not real properties.

## Try it on the live site

1. Open the live app and choose **Create an account** on the login page, or log in.
2. Open **Search** and try "quiet cabin near water with good rental upside".
3. Click **Save** on a result. The button changes to "Saved — Remove".
4. Open **Saved** in the menu. Only your own saves appear.
5. Open a **More like this** suggestion and save it too.

## How it is built

```
Browser (React, TanStack Router)
  │  server functions / POST /api/properties/search
  ▼
TanStack Start server (Vercel)
  │  reads the session cookie, creates a Supabase client with the user's token
  ▼
Supabase
  ├─ Auth
  ├─ Postgres + Row Level Security: property_listings, saved_properties, sample_listings
  ├─ pgvector: sample_listings.embedding, match_properties(query_embedding, match_count)
  └─ Edge Function "embed": gte-small embeddings, no outside API key
```

- **One search path.** Search, More like this and the seed script all embed through `src/lib/embeddings/generate.ts` and rank through `searchPropertiesByText` in `src/lib/property-search.ts`. There is one embedding column and one match function.
- **Privacy lives in the database.** Every query runs as the signed-in user, so RLS decides which rows come back. Hiding a button is not what protects data. The service-role key is not used by the app.
- **Secrets stay on the server.** Only `VITE_*` values reach the browser, and those are the public project URL and anon key.

The reasoning behind these choices is in [`docs/architecture-decisions.md`](docs/architecture-decisions.md) and [`docs/handoff/sprint4-auth-listings-decisions.md`](docs/handoff/sprint4-auth-listings-decisions.md).

## Tech stack

| Layer | Choice |
| --- | --- |
| App | TanStack Start + React 19, TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Data | Supabase Postgres, Row Level Security, pgvector |
| Embeddings | gte-small (384 dimensions) in a Supabase Edge Function |
| Validation | Zod |
| CI | GitHub Actions `quality` job: lint, typecheck, test, build on every pull request into `main` |
| Hosting | Vercel Hobby, Production deploys from `main` |

## Run it locally

You need **Node.js 22.12 or newer** (22.18+ to run the seed script) and npm.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the values from your Supabase project (Project Settings → API). The variables are `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `SUPABASE_URL`. `.env.local` is gitignored; never commit real values. The full checklist is [`docs/setup/supabase-env-checklist.md`](docs/setup/supabase-env-checklist.md).

3. Set up the database once, in the Supabase dashboard:
   - Run the SQL files in `supabase/migrations/` in name order.
   - Deploy `supabase/functions/embed/index.ts` as an Edge Function named `embed`.
   - Seed the sample listings: `node --env-file=.env.local scripts/seed-property-embeddings.ts` writes one SQL file and prints its path. Run that file in the SQL Editor.

4. Start the app and open http://localhost:3000:

   ```bash
   npm run dev
   ```

Without step 2 the public pages still load, but sign-in shows a message naming the missing variables.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Production build (also regenerates `src/routeTree.gen.ts`) |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` in strict mode |
| `npm run test` | Node's built-in test runner over `src/**/*.test.ts` |
| `npm run typecheck:errors` | Type-checks `src/fixtures/*.errors.ts`, which contain intentional errors (see `docs/type-safety/`) |
| `npm run generate-routes` | Regenerates the route tree by hand |

## Project layout

```
src/
  routes/          file-based routes: /, /about, /login, /auth/signup, /search, /saved,
                   /dashboard/*, and the POST /api/properties/search endpoint
  components/      site header and footer, dashboard frame (AppShell, Sidebar, MobileNav,
                   SessionBar), listings, search results, More like this
  server/          server functions for sponsor listings and saved properties
  lib/             auth session, Supabase clients, embeddings, property search, formatting
  types/           shared domain types
  mock/            dashboard mock data
supabase/          migrations (tables, RLS, match_properties) and the embed Edge Function
scripts/           seed script for sample listing embeddings
data/              made-up sample listings
docs/              requirements, decisions, handoffs and verification records
.github/workflows/ pr-ci.yml, the quality check on pull requests
```

## Documentation

The `docs/` folder is the delivery record for each sprint, including the misses and their corrections.

- Start with [`docs/handoff/sprint7-topic2-portfolio-handoff.md`](docs/handoff/sprint7-topic2-portfolio-handoff.md): the latest feature, how it was proven on Production, and what is still open.
- Saved Properties delivery: [`docs/saved-properties/`](docs/saved-properties/), including the [Production verification](docs/saved-properties/production-verification.md).
- Semantic search: [`docs/semantic-search-handoff.md`](docs/semantic-search-handoff.md) and [`docs/semantic-search-verification.md`](docs/semantic-search-verification.md).
- Auth and sponsor listings: [`docs/handoff/sprint4-auth-listings-decisions.md`](docs/handoff/sprint4-auth-listings-decisions.md) and [`docs/data-model-and-rls-matrix.md`](docs/data-model-and-rls-matrix.md).
- CI and review process: [`docs/ci/`](docs/ci/).
- Dashboard shell: [`docs/sprint3-handoff.md`](docs/sprint3-handoff.md) and [`docs/architecture-decisions.md`](docs/architecture-decisions.md).

## Known limits

- The dashboard Overview, Portfolio, Deals and Profile pages show mock data.
- Search runs over a small catalog of made-up listings.
- The saved-list privacy rule was checked through the app with two accounts on Production, and directly in the database with [`docs/saved-properties/privacy-test.sql`](docs/saved-properties/privacy-test.sql), which passed all 7 checks. That script is run by hand in the Supabase SQL Editor, not in CI.
- There are no automated tests against Supabase; the tests cover formatting, listing validation and the saved-properties server logic.

## How this was built

Ethan Jeppson built PREIshare as a semester project, starting from a fork of [EdTechForLearning/PREIShare-org-repo](https://github.com/EdTechForLearning/PREIShare-org-repo). Much of the code and documentation was drafted with AI coding agents. Every change went through a pull request that Ethan directed, reviewed and merged after the `quality` check passed, and features were counted as done only once checked on the Production URL.

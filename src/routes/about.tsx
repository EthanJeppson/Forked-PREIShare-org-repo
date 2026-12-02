import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/about')({
  component: About,
})

const BUILT_WITH = [
  ['App', 'TanStack Start, React and TypeScript (strict), styled with Tailwind CSS v4.'],
  ['Data', 'Supabase Postgres with Row Level Security, so each signed-in user reads and writes only their own rows.'],
  ['Search', 'gte-small embeddings stored with pgvector and ranked by one match_properties function.'],
  ['Delivery', 'Pull requests checked by GitHub Actions (lint, typecheck, tests, build), deployed on Vercel.'],
]

function About() {
  return (
    <main className="page-wrap px-4 py-12">
      <section className="island-shell grid gap-6 rounded-2xl p-6 sm:p-8">
        <div>
          <p className="island-kicker mb-2">About</p>
          <h1 className="display-title mb-3 text-4xl font-bold text-[var(--sea-ink)] sm:text-5xl">
            Property data an investor can act on.
          </h1>
          <p className="m-0 max-w-3xl text-base leading-8 text-[var(--sea-ink-soft)]">
            PREIshare is a real-estate intelligence app. It helps an investor
            decide what to do next with a building, a neighborhood or a deal.
            Today it searches a catalog of made-up demo listings by meaning,
            keeps a private shortlist for each signed-in investor, and suggests
            similar listings. The dashboard pages still run on mock data.
          </p>
        </div>

        <dl className="m-0 grid gap-4 sm:grid-cols-2">
          {BUILT_WITH.map(([term, detail]) => (
            <div key={term} className="grid gap-1">
              <dt className="text-sm font-semibold text-[var(--sea-ink)]">{term}</dt>
              <dd className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  )
}

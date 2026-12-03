# PREIshare Investor Dashboard — Requirements Brief

This file is the scope contract for the investor dashboard shell. Later routing, UI, and agent prompts should be checked against it. If a later change adds something this brief does not ask for, that change is out of scope until someone updates this file on purpose.

## 1. Product context

PREIshare turns property and market facts into a picture an investor can use to decide what to do next with a building, a neighborhood, or a deal. This sprint delivers only the investor dashboard shell: a clear home base with layout and placeholder content. Investors should be able to tell they are in PREIshare, move around the dashboard, glance at summary numbers, and scan recent activity. Live market data, real balances, sign-in, and account management are not part of this sprint.

## 2. Primary actor and goals

- **Actor:** Investor (a signed-in person looking at their own PREIshare dashboard)
- **Goals on first visit:**
  1. Recognize they are in the PREIshare investor area (product name in the header)
  2. Move among dashboard sections without getting lost
  3. See a few high-level portfolio numbers at a glance
  4. Scan recent activity related to their investments

## 3. Primary screens (this sprint)

| Screen | Purpose | In this sprint? |
|--------|---------|-----------------|
| Dashboard home | Shell, metric cards, and an activity list (placeholders) | Yes |
| Nested dashboard sections (placeholders / empty states) | Show that routing and navigation work | Yes (minimal) |
| Login / signup | Authentication | No (later) |
| Live portfolio detail / trades | Deeper investment tools with real data | No (later) |

Nested sections in this sprint are only enough to prove the shell. Placeholder pages an investor would recognize (for example a portfolio list, open deals, and a profile card) are fine. They use labeled sample content, not a live account.

## 4. Dashboard layout regions (must describe in UI work)

1. **Header** — PREIshare name or logo, plus a simple stand-in for the investor's account
2. **Navigation** — a sidebar on desktop; on a small screen, a menu the investor can open and close
3. **Metrics region** — cards for summary numbers (placeholders are allowed)
4. **Activity region** — a list of recent items (placeholders are allowed)
5. **Main content area** — where the current page's content shows inside the shell

The header, navigation, and main content stay in place. Only the main content changes when the investor picks another section.

## 5. Must-have vs later

### Must-have (demoable shell)

- File-based dashboard route(s) under a `/dashboard` area
- An app shell that puts the header, navigation, and main content together
- Responsive behavior: usable on mobile, tablet, and desktop widths
- Placeholder metric cards and a recent-activity list on the home page
- Empty-state or "not live" messaging when real data is not connected yet
- Navigation labels an investor would understand

### Later (explicitly out of scope now)

- Real Supabase queries, balances, or pgvector search
- Authentication, roles, and permissions UI
- Payments, a documents vault, and tax exports
- A polished design system beyond a clean, working layout
- Charts that need live time-series data

Anything else that sounds like a full finance product (wire transfers, tax reports, crypto tickers, a full accounting module) is later, or simply out of scope. Do not add it in this sprint.

## 6. Success criteria (how we know the shell is done)

Each line is something a person can check in a browser demo. Sample numbers are enough. Live data is not required.

- [ ] An investor can open the dashboard home route in the browser
- [ ] Header, navigation, metrics, and activity regions are all visible on desktop
- [ ] On a narrow (mobile) width, navigation remains usable (for example a mobile menu)
- [ ] Placeholder content is clearly labeled so stakeholders know the data is not live
- [ ] What was built matches this brief (no surprise extra features)
- [ ] A teammate can read this brief and understand the scope in under 5 minutes

## 7. Notes for AI-assisted build

- Every implementation prompt should point at this file and stay inside it.
- Prefer small steps: routes, then the shell, then navigation, then the metric and activity placeholders, then a responsive check.
- Placeholders are allowed. Beginner-readable labels are required.
- This sprint does not include authentication, payments, or live portfolio data.
- Reject output that adds out-of-scope finance features unless a person asks for them and updates this brief first.
- If a draft adds something that was not in the notes for this shell, delete it or move it to Later.

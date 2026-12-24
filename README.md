# Ovation — Event-Centric Travel & Experience Marketplace

> **Every event is a journey.** Discover the event. Plan the journey. Compare the complete cost. Experience more.

An India-first, event-first travel marketplace. Users start with an event — not a flight or hotel — and get a
personalised, budget-aware plan for everything needed to attend: tickets, return travel, a stay near the venue, food,
local transport and a small buffer. Every price carries a clear label: **Live**, **Estimated** or **Demo**.

The working brand is **Ovation** — the applause at the end of a show — with the tagline *Every event is a journey.*
The name is configured in one place: set `NEXT_PUBLIC_BRAND_NAME` (or edit `src/lib/brand.ts`) to rename the product
everywhere — navigation, metadata, manifest, footer and notices.

---

## What is in this build (Milestone 1)

This repository implements the first working product from the master specification — **event discovery + trip
intelligence** — with a real database, authentication, role-based access control, an installable PWA shell, and
functional organizer and operations portals.

| Area | Included |
| --- | --- |
| Public website | Editorial homepage (hero, featured, rail, categories, calendar, sample trips, budget CTA), event directory with search / filters / sort, event detail pages with tickets, map, provenance and live trip estimate |
| Trip planner | Origin, travellers, dates, budget, transport / stay / food preferences, max travel time → three complete plans (Saver, Best balance, Comfort+) |
| Cost engine | Deterministic, explainable, pure TypeScript. Components: ticket, travel, stay, food, local transport, 5% buffer. Integer paise throughout |
| Editing | Swap travel option, stay or ticket class and the total recalculates instantly with the same formulas; add a night and regenerate |
| Accounts | Email sign-up / sign-in, secure httpOnly sessions, home city, account page, sign out |
| Saved trips | Save a plan (server recomputes the price), list saved trips, full itinerary page (journey, expenses, reminders, booking links), print / save PDF, delete |
| PWA | Manifest, service worker, offline fallback, cached public pages and saved itineraries, update prompt, network status strip, installable icons |
| Organizer portal | Organization-scoped event list, submit events, edit own events (edits return to moderation) |
| Operations / admin portal | Overview, moderation queue (publish / reject / unpublish), event management (create / edit / delete / feature), audit log, first-party analytics funnel |
| Analytics & referrals | Event views, trip generations, saved trips, outbound referral clicks with provider attribution; `/r/[ref]` redirect logger that cannot be used as an open redirect |
| Security | scrypt password hashing, DB sessions, Origin checks on mutations, Zod validation on all inputs, server-side RBAC, organization scoping, audit logs, security headers + CSP, rate limiting, no secrets in client code |

### Deliberately not in this build

Full flight/rail/hotel reservation engines, payments, refunds, a full partner portal UI, live provider inventory,
AI trip assistant, Google OAuth, native apps, microservices. All integrations ship as clearly labelled
**development providers** (see below) — no fake booking flow is presented as real.

---

## Quick start

Requirements: Node.js 20+ (tested on Node 24), npm.

```bash
cp .env.example .env        # then edit SESSION_SECRET (openssl rand -hex 32)
npm install
npm run db:setup            # applies migrations + seeds demo data (SQLite file at prisma/dev.db)
npm run dev                 # http://localhost:3000
```

Production build (also required to try the PWA — the service worker registers in production only):

```bash
npm run build
npm start                   # http://localhost:3000
```

Other scripts:

```bash
npm test                    # Vitest: 21 engine + formatting tests
npm run typecheck           # tsc --noEmit (strict)
npm run db:seed             # re-seed (idempotent)
npm run icons               # regenerate PWA icons from inline SVG (sharp)
# fresh database: delete prisma/dev.db, then run npm run db:setup
```

### Demo accounts (development only — password `demo1234`)

| Email | Role | What they can do |
| --- | --- | --- |
| `traveller@demo.test` | Customer | Discover, plan, save trips |
| `organizer@demo.test` | Event organizer (Mirrorball Live) | Submit and edit **own** events; no publishing |
| `partner@demo.test` | Travel/hospitality partner | Role + permissions seeded; partner portal UI is Phase 2 |
| `support@demo.test` | Customer support | Read-only event/trip access, support permission |
| `ops@demo.test` | Platform operations admin | Publish/moderation, event management, analytics |
| `admin@demo.test` | Platform super admin | Everything above + delete events, roles, settings |

Public sign-up creates a Customer account.

---

## Walk through the core journey

1. Open `/` — editorial homepage. Scroll to **“Know the real cost”** or click **Explore events**.
2. Open an event, e.g. `/events/afterhours-arena-night-mumbai`. The sidebar shows a live complete-trip estimate for
   your city and traveller count (computed in the browser with the same engine).
3. Click **Build my full trip** → `/plan/afterhours-arena-night-mumbai`.
4. Keep defaults (Chandigarh, 2 travellers, budget ₹20,000 pp) or adjust. Press **Generate trip plans**.
5. Compare Saver / Best balance / Comfort+. A budget you set is a hard constraint: over-budget plans are flagged and
   never marked “Recommended”.
6. In **Adjust this plan**, swap the travel option, the stay or the ticket class — the total and every line update
   instantly. **Add one more night** regenerates the plans.
7. **Save this trip** (sign in first, or use `traveller@demo.test`). The server recomputes the total from your
   choices before storing — client-supplied prices are ignored.
8. `/trips` lists saved itineraries; `/trips/[id]` is the full itinerary with expense lines, journey times, reminders
   and partner links. Visit it once in a production build and it opens offline.

Other paths worth trying:

- `/events?q=comedy`, `/events?category=music&city=mumbai&sort=price_asc`
- Booking links (ticket / travel / stay) → `/r/<offer>` records a referral click → `/go/<offer>` notice page.
- Sign in as `organizer@demo.test` → `/organizer` → edit the submitted event “Sunset Sessions”.
- Sign in as `admin@demo.test` → `/admin` → publish or reject it, then see it in `/events` and `/admin/analytics`.
- Sign in as `organizer@demo.test` and open `/admin` → redirected to `/account?denied=1`.
- Install the PWA from a production build (Chrome/Edge: install icon in the address bar) and go offline.

---

## Technology and architecture decisions

The specification's target stack is a pnpm/Turborepo monorepo with Next.js + NestJS + PostgreSQL + Redis. For this
single-milestone build the smallest architecture that proves the product was chosen, without throwing away the
design:

| Decision | What was built | Why / path to the target stack |
| --- | --- | --- |
| **Modular monolith** | One Next.js App Router app: server components for pages, REST route handlers under `/api/v1`, a pure domain engine in `src/lib/engine` | Fewer moving parts for the MVP. The engine has no framework or DB imports, so it can move to a NestJS service unchanged when needed |
| **Database** | Prisma ORM with **SQLite** for zero-setup local development | Schema is normalised and portable: change `provider` in `prisma/schema.prisma` to `postgresql`, point `DATABASE_URL` at Postgres, re-run migrations. All money is integer paise; no SQLite-only features are used |
| **Background jobs** | Not in Milestone 1 | Provider sync jobs are Phase 2 (BullMQ + Redis) |
| **Design system** | Tailwind + CSS variables + custom components (`src/app/globals.css`) | Three-colour palette (Ink `#171717`, Warm Ivory `#F5F0E8`, Signal Red `#E54832`), Space Grotesk + Inter + Instrument Serif via `next/font` (self-hosted at build), squared controls, hairline rules, tabular numerals |
| **Motion** | Motion (React) for reveals and animated prices; GSAP for the homepage hero entrance; Lenis for optional homepage smooth scroll | All three are loaded only where used. `prefers-reduced-motion` disables everything; content is visible without JS |
| **Auth** | Email + password (scrypt via `node:crypto`), DB-backed sessions, httpOnly `SameSite=Lax` cookie (Secure in production) | Google OAuth needs client credentials and is not included. CSRF is handled with SameSite cookies + Origin checks on every mutating API route |
| **Live providers** | Provider adapter contract in `src/lib/engine/catalog.ts` + `vehicle`-style development providers (`dev-rail`, `dev-road`, `dev-air`, `dev-stay`, `dev-tickets`, `dev-food`, `dev-local`) | No provider APIs or affiliate agreements exist yet. Development offers always open a notice page; no live price is ever claimed. Approved APIs plug in by implementing the adapter and swapping `resolveOffer` / catalog lookups |
| **PWA** | Hand-written `public/sw.js` + `src/app/manifest.ts` | Network-first for pages, cache-first for static assets, offline fallback. Accounts, portals, API and `/r` redirects are never cached. Saved itineraries (public path `/trips`) are cached for offline use — note this on shared devices |

### The recommendation engine (`src/lib/engine`)

Pure, deterministic and shared by the API and the browser (so edits re-price instantly with the same code).

- **Route model** — great-circle distance between 15 Indian cities × 1.2 for rail/road. Train classes (SL, 3A, 2A),
  buses (sleeper, Volvo) and economy flights are generated with speed, comfort, fare-per-km and fixed overheads, then
  rounded deterministically.
- **Hard constraints** — valid dates (departure ≤ event start, return ≥ event end), traveller count 1–12, arrival at
  least 60 minutes before the event, optional maximum travel time, preferred mode filter, hotel tier, and the
  per-person budget. A plan over budget is shown with the amount over, but is **never** recommended.
- **Stay** — a development catalogue of six stays per launch city (two each: hostel / budget / premium). Distance to
  the venue is computed with haversine; rooms = ceil(travellers / 2); nights run from arrival date to return date.
- **Cost** — `ticket + return travel + stay + food (per day × trip days) + local transport (transfers + per-day) + 5%
  contingency` (rounded to the nearest ₹10). All values are integer paise. Components always sum to the total.
- **Ranking** — `score = wc·C + wt·T + wh·H + wq·Q + wf·F` where C = relative cost, T = relative travel time,
  H = hotel proximity, Q = comfort/quality (transport, stay rating, food preference, ticket tier), F = schedule
  buffer. Weights by plan: Saver `{cost .65}`, Best balance `{cost .35, time .25, hotel .20, quality .10}`,
  Comfort+ `{quality .35, hotel .25, time .20}`. The Saver plan is always the lowest total cost within budget.
- **Confidence** — `live` (all live/verified sources), `mixed`, `estimated` (development model) or `demo` (sample
  data). The UI renders these as badges on every plan and every line item.
- **Explanation** — each plan returns a plain-language explanation, highlights (arrival buffer, stay distance, budget
  room) and swap alternatives.

### Roles and permissions

Relational RBAC: `Role`, `Permission`, `RolePermission`, `UserRole`, `Organization`, `OrganizationMember`.

- Roles: `CUSTOMER`, `ORGANIZER`, `PARTNER`, `SUPPORT`, `OPS_ADMIN`, `SUPER_ADMIN` — never an `is_admin` boolean.
- Permissions include `events.read/create/update/publish/delete`, `providers.manage`, `users.manage`,
  `roles.manage`, `trip_plans.read/manage`, `analytics.read`, `referrals.read`, `support.manage`,
  `system.settings.manage`.
- Server-side enforcement in every API route and every protected page layout. Organizers are scoped to their own
  organization (`event.organizerOrgId === org.id`); opening another organizer's event returns 404, editing returns 403.
- The `/admin` portal is restricted to `OPS_ADMIN` and `SUPER_ADMIN` roles; all other roles are redirected.
- Sensitive operations (create, edit, delete, publish/reject/unpublish) write to `audit_logs`.

### API (`/api/v1`)

See [`docs/api.md`](docs/api.md) for request/response details.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/health` | — | Health check (DB status) |
| POST | `/api/v1/auth/signup` | — | Create customer account + session |
| POST | `/api/v1/auth/login` | — | Sign in |
| POST | `/api/v1/auth/logout` | session | Sign out |
| GET | `/api/v1/events` | — | Public event search (`q`, `category`, `city`) |
| POST | `/api/v1/events` | organizer / admin | Create event (organizer → `SUBMITTED`, admin may publish) |
| PATCH | `/api/v1/events/:id` | owner organizer / admin | Edit event (organizer edits re-enter moderation) |
| DELETE | `/api/v1/events/:id` | `events.delete` | Delete event |
| POST | `/api/v1/events/:id/moderate` | `events.publish` | `publish` / `reject` / `unpublish` / `submit` |
| POST | `/api/v1/trips/generate` | optional | Deterministic trip plans (anonymous allowed) |
| GET | `/api/v1/trips` | session | My saved trips |
| POST | `/api/v1/trips` | session | Save a trip (server recomputes prices) |
| DELETE | `/api/v1/trips/:id` | owner | Delete saved trip |
| POST | `/api/v1/analytics/events` | optional | First-party analytics beacon |
| GET | `/r/:offerRef` | optional | Log referral click + redirect (catalog-validated target) |
| GET | `/go/:offerRef` | — | Development provider notice page |

### Project structure

```
src/
  app/
    (site)/            marketing + discovery + customer pages (home, events, event detail, plan, trips, login, signup, account, legal)
    (admin)/admin/     operations & admin portal
    (organizer)/       organizer portal
    api/v1/            REST route handlers
    go/[ref]/          development-provider notice page
    offline/           PWA offline fallback
    manifest.ts        web app manifest (brand-driven)
  components/          layout, motion (Reveal, ParallaxImage, Marquee, PosterMarquee, CountUp, ScrollProgress, PageTransition, HeroIntro, SmoothScroll), events (EventCard, ScrollRail, CategoryShowcase, BudgetQuickPlanner, TripCostPreview), planner, auth (LoginForm, SignupForm, AuthSplit), portal (PortalShell, PortalNav, EventForm, ModerationButtons, AnimatedBar), pwa, ui
  lib/
    engine/            pure domain engine: types, catalog, transport, plan, time
    auth/              password hashing, sessions, permissions
    events.ts, validation.ts, analytics.ts, format.ts, brand.ts, prisma.ts, rate-limit.ts
prisma/                schema.prisma, migrations/, seed.ts
public/                sw.js, icons/, images/ (Unsplash photos)
tests/                 engine.test.ts (Vitest)
scripts/gen-icons.mjs  PWA icon generator
docs/                  api.md, architecture.md, design.md
```

---

## Data notice

Everything in the seeded catalogue is **development data**: 10 published demo events + 1 organizer submission across
Mumbai, Delhi NCR, Bengaluru, Pune, Hyderabad and Chandigarh. Ticket prices are sample prices. Travel, stay, food and
local transport figures come from the deterministic development pricing model. Nothing is a live quote. When real
providers are added they must be connected through approved APIs or affiliate agreements and normalised into the same
types — never scraped.

Photography is from [Unsplash](https://unsplash.com) (Unsplash Licence), stored locally under `public/images/`.

## Security checklist (implemented)

- scrypt password hashing with per-user salt, timing-safe compare
- Random 256-bit session tokens, stored hashed; httpOnly, SameSite=Lax, Secure in production; 30-day expiry
- Origin check on all mutating API routes; SameSite cookies; Zod validation everywhere; Prisma parameterised queries
- React escaping + CSP (`default-src 'self'`, no third-party scripts) and security headers in `next.config.ts`
- Server-side permission checks and organization scoping; page layouts guarded server-side
- Audit logs for moderation and event mutations; in-memory rate limits on login, signup, trip generation, saves
- Redirect target for referral links always comes from the internal catalog (no open redirect)
- Service worker never caches `/api`, `/admin`, `/organizer`, `/account`, `/login`, `/signup`, `/r`, `/go`

## Next phases (not in this milestone)

1. **Commercial integrations** — approved flight/hotel/bus ticketing APIs and affiliate deep links via provider
   adapters; referral conversion reporting; partner portal UI.
2. **AI trip assistant** — structured tool-calling layer on top of `generateTripPlans` / `buildCustomPlan` (never
   inventing prices), with feature flag `ai_trip_assistant`.
3. **Scale & ops** — Postgres + Redis, BullMQ sync jobs, Sentry, PostHog, Vercel/cloud deployment, CI pipeline.

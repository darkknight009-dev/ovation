# Architecture notes

## Shape

A single Next.js 15 (App Router) application is the modular monolith:

```
Browser (PWA)
  ├── Server Components ── Prisma ── SQLite (dev) / PostgreSQL (target)
  ├── Client Components ── /api/v1 route handlers ── services ── pure engine
  └── Service worker ── cache shell, public pages, saved itineraries
```

- **Pages** are server components. Data is read directly with Prisma inside the server component; mutations go through
  REST route handlers with Zod validation and permission checks.
- **Domain logic** lives in `src/lib/engine` as pure functions (no Next.js, Prisma or Node APIs). The same code runs
  in the generate endpoint and in the browser for instant re-pricing after a component swap (`buildCustomPlan`).
- **Mutations** never trust client-computed prices: saving a trip re-runs `buildCustomPlan` on the server from the
  submitted selection.

## Data model (Prisma)

- Identity & access: `User`, `Session`, `Role`, `Permission`, `RolePermission`, `UserRole`, `Organization`,
  `OrganizationMember`, `AuditLog`
- Events: `EventCategory`, `Venue`, `Event` (status, source, sourceId, confidence, lastSyncedAt, currency, timezone),
  `TicketType`
- Trip planning: `TripPlan`, `TripPlanItem`
- Providers & referrals: `Provider`, `ProviderClick`
- Analytics & config: `AnalyticsEvent`, `FeatureFlag`, `SystemSetting`

Design rules:

- All money is integer **paise**; no floating-point money in storage or calculations (engine fares are derived as
  rupees then rounded to ₹10 before conversion).
- Every event carries provenance: `source`, `sourceId`, `sourceUrl`, `confidence`, `lastSyncedAt`, `currency`,
  `timezone`. `@@unique([source, sourceId])` supports deduplication of future feeds.
- `Event.status`: `DRAFT → SUBMITTED → PUBLISHED | REJECTED`, plus `ARCHIVED`. Only `PUBLISHED` is publicly readable.
- Deleting an event cascades to its tickets and saved trips; deleting a user cascades to sessions and trips
  (data minimisation).
- The SQLite datasource avoids any external service for local development. To use Postgres: set
  `datasource db { provider = "postgresql" }`, update `DATABASE_URL`, regenerate migrations. No SQLite-specific
  syntax is used (status/type fields are strings validated in app code rather than enums).

## Provider adapter path

Development data is isolated in `src/lib/engine/catalog.ts`:

- `getHotelsForCity`, `FOOD_RATES`, and the transport class tables in `src/lib/engine/transport.ts` are the three
  data sources the engine reads.
- `resolveOffer(ref)` maps an offer reference to a provider and redirect target. Today every provider is a
  development placeholder (`isDevelopment: true`) whose target is the in-app `/go/...` notice page.
- To integrate a real provider: implement an adapter that returns the same `TransportOption` / `HotelOption` shapes
  (with `sourceType: "live_provider"` and real `bookingUrl`s), register it in the catalog lookup, and keep the
  `resolveOffer` whitelist so redirects come only from server-side configuration. No frontend component depends on a
  third-party schema.

The adapter contract expected by the specification:

```ts
interface ProviderAdapter {
  getProviderId(): string;
  search(request: ProviderSearchRequest): Promise<ProviderSearchResult>;
  normalize(result: unknown): NormalizedOffer[];
  getBookingUrl(offer: NormalizedOffer): Promise<string | null>;
  healthCheck(): Promise<boolean>;
}
```

## Auth, sessions, RBAC

- Passwords: scrypt (N=default, 64-byte key) with a 16-byte random salt, stored as `scrypt$salt$hash`, compared with
  `timingSafeEqual`.
- Sessions: 32-byte random token in an httpOnly, SameSite=Lax cookie (`Secure` in production); only the SHA-256 hash
  (with `SESSION_SECRET`) is stored in `Session`. 30-day expiry, deleted on logout.
- `getCurrentUser()` (React `cache`) resolves roles, flattened permissions and organization memberships per request.
- Authorization checks exist at three levels: page layouts (`requirePageUser`, `isAdmin`, organizer membership), API
  route handlers (permission + ownership/org checks), and engine hard constraints.
- CSRF: SameSite=Lax cookie + `Origin`/`Host` check on every mutating route (`isSameOriginRequest`).
- Rate limiting: in-memory token buckets (`src/lib/rate-limit.ts`) for auth, trip generation, saving, analytics and
  event creation. Replace with Redis when running multiple instances.

## PWA

`public/sw.js` (hand-written, versioned):

- Precache: `/offline`, icons, hero image.
- Navigations: network-first; successful public pages (`/`, `/events…`, `/plan…`, `/trips…`, `/legal`, `/offline`) are
  stored in a page cache; failures fall back to the cached page (query-string tolerant for `/events`) then `/offline`.
- Static assets (`/_next/static`, `/images`, `/icons`): cache-first with background refresh.
- Excluded from all caching: `/api`, `/r`, `/go`, `/admin`, `/organizer`, `/account`, `/login`, `/signup`.
- Update flow: the page listens for a waiting worker and shows an "Update now" prompt → `SKIP_WAITING` →
  `controllerchange` reload. Version updates are picked up on tab visibility.
- Registration happens only in production builds (`PwaManager`). Offline status strip is always active.

## Motion layer

- `src/components/motion/`: `Reveal` (whileInView fade-up), `ParallaxImage` (client wrapper: scroll-linked `y`
  drift on the image inside an `overflow-hidden` box, optional flat ink scrim, content children on top),
  `Marquee` (server-safe CSS marquee with pause and reduced-motion fallback), `PosterMarquee` (event poster strip),
  `CountUp` (animates only in view; no-JS fallback is the final value), `ScrollProgress` (spring progress bar),
  `PageTransition` + `template.tsx` in `(site)`, `(admin)` and `(organizer)` (CSS-only route entrance),
  `HeroIntro` (GSAP homepage hero) and `SmoothScroll` (Lenis, homepage only).
- `src/components/events/CategoryShowcase.tsx`: desktop hover/focus preview card that follows the pointer with a
  spring; plain links on touch and keyboard.
- All parallax and reveal effects are decorative. No price, count or label depends on animation.

## Known trade-offs and limits

- Analytics is first-party and table-based; no PostHog/Sentry in this build.
- No AI trip assistant yet (feature flag `ai_trip_assistant` is seeded off). The engine already returns structured
  explanations and alternatives that a tool-calling assistant can consume.
- Partner portal UI, Google OAuth, payments/refunds, provider sync jobs and email notifications are deferred.
- Development pricing is symmetric (return fare = outbound fare) and railway fares are estimates, not IRCTC data.
- The homepage's sample trips are generated at request time by the engine for fixed origin/event pairs.
- Testing covers the engine and formatting (21 unit tests) plus manual end-to-end verification of the API and RBAC
  flows. Playwright/browser E2E is proposed for Phase 2 (not included).

# API reference — `/api/v1`

Base URL: `/api/v1`. JSON request/response. Mutating requests must be sent from the same origin (`Origin` header
matching `Host`) and browser flows use the httpOnly `session` cookie. Errors use `{ "error": "message" }` with an
appropriate status code (`400`, `401`, `403`, `404`, `409`, `429`, `500`).

Money is always **integer paise** (`₹17,450.00` = `1745000`). Dates in planning inputs are IST calendar dates
(`YYYY-MM-DD`). Timestamps are ISO 8601.

---

## Auth

### POST `/api/v1/auth/signup`

```json
{ "name": "Aarav Mehta", "email": "aarav@example.com", "password": "min 8 characters", "homeCity": "pune" }
```

→ `201` `{ "user": { "id", "name", "email" } }` and sets the `session` cookie. Creates a `CUSTOMER` role assignment.
`409` if the email exists. Rate limit: 8 / 10 min / IP.

### POST `/api/v1/auth/login`

```json
{ "email": "traveller@demo.test", "password": "demo1234" }
```

→ `200` `{ "user": { "id", "name", "email" } }` + `session` cookie. `401` with one generic message for unknown email
or wrong password. Rate limit: 10 / 10 min / IP.

### POST `/api/v1/auth/logout`

→ `200` `{ "ok": true }`, deletes the DB session and clears the cookie.

---

## Events

### GET `/api/v1/events`

Public. Query params: `q` (text search), `category` (slug), `city` (city slug). Returns up to 100 published events
sorted by start time.

```json
{
  "data": [
    {
      "id": "cmy0q7xak…",
      "slug": "afterhours-arena-night-mumbai",
      "title": "Afterhours Arena Night: Mumbai",
      "category": "Music",
      "venue": "NSCI Dome, Worli",
      "city": "Mumbai",
      "startsAt": "2027-01-30T14:00:00.000Z",
      "endsAt": "2027-01-30T18:00:00.000Z",
      "priceFromPaise": 150000,
      "confidence": "demo",
      "isFeatured": true,
      "source": "curated"
    }
  ],
  "meta": { "count": 10, "currency": "INR" }
}
```

### POST `/api/v1/events`

Requires `events.create`. Organizers (organization members) create `SUBMITTED` events for their own organization;
platform admins (`events.publish`) may set `publish: true` to publish immediately. Rate limit: 30 / hour / IP.

```json
{
  "title": "Sunset Sessions — Rooftop Acoustic",
  "subtitle": "Optional",
  "description": "At least 20 characters describing the event.",
  "categorySlug": "music",
  "venueId": "venue cuid",
  "startsAt": "2027-02-27T19:00:00+05:30",
  "endsAt": "2027-02-27T22:00:00+05:30",
  "imageUrl": "/images/editorial-singer.jpg",
  "imageAlt": "Singer on stage",
  "isFeatured": false,
  "publish": false,
  "tickets": [{ "name": "General", "description": "Entry", "priceRupees": 699 }]
}
```

→ `201` `{ "event": { "id", "slug", "status" } }`. Ticket prices are converted to paise on the server.

### PATCH `/api/v1/events/:id`

Same body as create. Allowed for platform admins or an organizer whose organization owns the event. Organizer edits
reset the status to `SUBMITTED` (re-moderation). `403` for another organizer's event. Writes an audit log entry.

### DELETE `/api/v1/events/:id`

Requires `events.delete` (super admin). Deletes the event and its tickets/trips (cascade). Audited.

### POST `/api/v1/events/:id/moderate`

Requires `events.publish` (ops admin / super admin).

```json
{ "action": "publish" }   // publish | reject | unpublish | submit
```

→ `200` `{ "event": { "id", "status", "slug" } }`. Audited as `event.publish` etc.

---

## Trip planning

### POST `/api/v1/trips/generate`

Anonymous allowed. Validated with Zod, then passed to the pure deterministic engine.

```json
{
  "eventId": "cmy0q7xak…",
  "originCity": "chandigarh",
  "travelers": 2,
  "departDate": "2027-01-28",
  "returnDate": "2027-01-31",
  "budgetPerPersonPaise": 2000000,
  "maxTravelHours": null,
  "transportPref": "any",
  "hotelPref": "budget",
  "foodPref": "mixed"
}
```

`transportPref`: `any | train | bus | flight` · `hotelPref`: `hostel | budget | premium` ·
`foodPref`: `affordable | mixed | premium` · `travelers`: 1–12 · `budgetPerPersonPaise` / `maxTravelHours` may be `null`.

Response (abridged — full type in `src/lib/engine/types.ts`):

```json
{
  "eventId": "cmy0q7xak…",
  "currency": "INR",
  "generatedAt": "2026-12-24T00:00:00.000Z",
  "input": { "...": "validated input, dates may be echoed as sent" },
  "originCity": "chandigarh",
  "destinationCity": "mumbai",
  "distanceKm": 1354,
  "plans": [
    {
      "planType": "balanced",
      "label": "Best balance",
      "recommended": true,
      "totalPaise": 2535000,
      "perPersonPaise": 1267500,
      "withinBudget": true,
      "overBudgetByPaise": 0,
      "costConfidence": "estimated",
      "components": [
        { "category": "ticket", "label": "Event ticket — Floor", "detail": "2 × ₹3,000", "pricePaise": 600000, "sourceType": "demo", "offerRef": "tkt:cmy0…:1", "bookingUrl": "/r/tkt%3Acmy0…%3A1" },
        { "category": "transport", "label": "Travel — Sleeper class (SL)", "detail": "Round trip for 2 · 31h 54m each way", "pricePaise": 304000, "sourceType": "estimated", "offerRef": "tr:train:sl" },
        { "category": "hotel", "label": "Stay — Hotel Midtown Dadar", "detail": "Dadar · 1 night × 1 room · 3.1 km from NSCI Dome, Worli", "pricePaise": 320000, "sourceType": "estimated", "offerRef": "htl:mumbai:midtown-dadar" },
        { "category": "food", "label": "Food — Mixed", "detail": "…", "pricePaise": 760000, "sourceType": "estimated" },
        { "category": "local_transport", "label": "Local transport", "detail": "…", "pricePaise": 350000, "sourceType": "estimated" },
        { "category": "contingency", "label": "Contingency buffer (5%)", "detail": "…", "pricePaise": 200000, "sourceType": "estimated" }
      ],
      "transport": { "id": "train:sl", "mode": "train", "serviceName": "Sleeper class (SL)", "travelHours": 31.9, "outDepartAt": "…", "outArriveAt": "…", "retDepartAt": "…", "retArriveAt": "…", "perPersonRoundTripPaise": 152000, "totalPaise": 304000, "sourceType": "estimated", "providerSlug": "dev-rail", "offerRef": "tr:train:sl" },
      "hotel": { "id": "mumbai:midtown-dadar", "name": "Hotel Midtown Dadar", "area": "Dadar", "tier": "budget", "pricePerNightPaise": 320000, "rating": 4.0, "distanceKm": 3.1, "nights": 1, "rooms": 1, "totalPaise": 320000 },
      "ticket": { "name": "Floor", "ticketIndex": 1, "unitPricePaise": 300000, "count": 2, "totalPaise": 600000, "sourceType": "demo" },
      "food": { "preference": "mixed", "ratePerDayPaise": 95000, "days": 4, "totalPaise": 760000, "sourceType": "estimated" },
      "localTransport": { "totalPaise": 350000, "detail": "Transfers + local travel for 4 days", "sourceType": "estimated" },
      "contingency": { "percent": 5, "totalPaise": 200000, "sourceType": "estimated" },
      "hotelNights": 1,
      "travelHours": 31.9,
      "explanation": "Balances cost, travel time and comfort: …",
      "highlights": ["…"],
      "score": { "total": 0.656, "cost": 0.83, "time": 0.0, "hotel": 0.79, "quality": 0.6, "feasibility": 1.0, "weights": { "cost": 0.35, "time": 0.25, "hotel": 0.2, "quality": 0.1, "feasibility": 0.1 } },
      "bookingLinks": [{ "category": "ticket", "label": "Event ticket — Floor", "providerSlug": "dev-tickets", "offerRef": "tkt:…:1", "url": "/r/tkt%3A…" }],
      "selection": { "planType": "balanced", "transportId": "train:sl", "hotelId": "mumbai:midtown-dadar", "ticketIndex": 1 }
    }
  ],
  "alternatives": {
    "transport": [{ "id": "train:sl", "…": "feasible options only" }],
    "hotels": [{ "id": "mumbai:midtown-dadar", "…": "stays matching the chosen tier" }]
  },
  "recommendation": "balanced",
  "budgetMessage": null,
  "notes": ["…"],
  "disclaimer": "All prices are development estimates, not live inventory or confirmed booking prices. …"
}
```

Engine error responses use `400` with `{ "error": "human message", "code": "NO_TRANSPORT | DEPART_AFTER_EVENT | RETURN_BEFORE_EVENT | INVALID_DATES | UNKNOWN_ORIGIN | UNKNOWN_CITY | INVALID_TRAVELERS | INVALID_BUDGET | INVALID_MAX_HOURS | NO_TICKETS | NO_PLAN" }`.
Rate limit: 60 / min / IP.

> The browser calls the same engine function directly after generation for instant component swaps
> (`buildCustomPlan`). The server recomputes again when a trip is saved, so client edits cannot alter stored prices.

### GET `/api/v1/trips`

Session required. Returns the signed-in user's saved trips (newest first, max 50):

```json
{ "data": [{ "id": "…", "event": { "title", "slug", "imageUrl" }, "planType": "balanced", "label": "Best balance", "travelers": 2, "originCity": "chandigarh", "destinationCity": "mumbai", "departDate": "2027-01-28", "returnDate": "2027-01-31", "totalPaise": 2535000, "perPersonPaise": 1267500, "createdAt": "…" }] }
```

### POST `/api/v1/trips`

Session required. Only the choice is accepted — prices are recomputed server-side with `buildCustomPlan`.

```json
{
  "eventId": "cmy0q7xak…",
  "input": { "...": "same shape as /trips/generate" },
  "selection": { "planType": "balanced", "transportId": "train:sl", "hotelId": "mumbai:midtown-dadar", "ticketIndex": 1 }
}
```

→ `201` `{ "id": "trip cuid" }`. Stores a `TripPlan` snapshot plus normalised `TripPlanItem` rows.

### DELETE `/api/v1/trips/:id`

Session required; owner only (`404` otherwise). → `200` `{ "ok": true }`.

---

## Referrals

### GET `/r/:offerRef`

`offerRef` is validated against the internal offer format (`tr:`, `htl:`, `tkt:`, `food:`, `local:`). Unknown refs
redirect to `/events`; the redirect target is always derived from the catalogue, never from the request.

Records a `ProviderClick` (provider, offerRef, category, target, optional `?trip=<tripPlanId>`, user, referer,
user-agent) and an `outbound_click` analytics event, then `302` redirects to the offer target. Development providers
target `/go/:offerRef`, a notice page explaining that no live booking exists yet.

---

## Analytics

### POST `/api/v1/analytics/events`

```json
{ "name": "event_view", "path": "/events/afterhours-arena-night-mumbai", "props": { "slug": "afterhours-arena-night-mumbai" } }
```

`name` is one of `event_view`, `planner_open`, `event_click`, `outbound_intent`. Server also records `trip_generated`,
`trip_saved`, `outbound_click`, `auth_signup`, `event_created` directly. Rate limit: 120 / min / IP.

### GET `/api/v1/health`

→ `200` `{ "ok": true, "time": "…", "db": "up", "version": "0.1.0" }` (`503` if the DB check fails).

---

## Page routes (server-rendered)

| Route | Access | Notes |
| --- | --- | --- |
| `/` | public | Editorial homepage |
| `/events` | public | Directory; filters via query `q`, `category`, `city`, `month`, `maxPrice`, `sort` |
| `/events/[slug]` | public (published only) | 404 for drafts/unpublished |
| `/plan/[slug]` | public | Prefill via `?from=city&t=2&budget=20000` |
| `/trips`, `/trips/[id]` | signed-in owner | Redirects to `/login?next=…` when signed out; 404 for other users' trips |
| `/login`, `/signup`, `/account` | public / signed-in | `next` param is restricted to relative paths |
| `/organizer`, `/organizer/events/new`, `/organizer/events/[id]` | organizer org members | 404 for events outside the organizer's organization |
| `/admin`, `/admin/events`, `/admin/events/new`, `/admin/events/[id]`, `/admin/analytics` | OPS_ADMIN / SUPER_ADMIN | Other roles → `/account?denied=1` |
| `/go/[ref]` | public | Development provider notice |
| `/offline` | public | PWA fallback |
| `/legal` | public | About, data, partners, privacy, terms |

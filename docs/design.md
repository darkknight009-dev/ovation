# Design direction — “Afterhours”

An editorial event-publication aesthetic for the marketing and discovery experience, with a dense, fast,
conversion-focused application UI for planning and portals. One brand, one design system.

## Palette (strict)

| Token | Value | Use |
| --- | --- | --- |
| Ink Black | `#171717` | Dominant dark surfaces, type, header/footer |
| Warm Ivory | `#F5F0E8` | Dominant light surfaces and cards |
| Signal Red | `#E54832` | CTAs, active states, price highlights, accents only |
| Hairlines | `rgba(23,23,23,.15)` | Rules and dividers instead of card shadows |
| Functional status only | `ok #2F6B4F`, `warn #9A6400`, `err #B3261E` | Price confidence, budget warnings, errors |

No gradients as decoration, no glass effects, no extra brand colours, no emoji.

## Type

- **Display:** Space Grotesk (500/600/700), uppercase, tight tracking (`-0.045em`) for hero/section titles.
- **Body/UI:** Inter.
- **Editorial accent:** Instrument Serif italic, used sparingly for a single phrase per heading.
- **Numbers:** Inter with `font-variant-numeric: tabular-nums` (`.tnum`) for every price and comparison.
- All loaded with `next/font` (self-hosted at build, `display: swap`).

## Structure & components

- Squared corners (2px radius) on buttons and inputs; images in 4:5 poster frames or full-bleed hero.
- Hairline rules, numbered section tags (`01 / Featured`), oversized date blocks, ticket-like plan tabs.
- Buttons: `.btn` + `.btn-primary` (Signal Red), `.btn-ink`, `.btn-outline`, `.btn-outline-paper`, `.btn-ghost`,
  sizes `sm/md/lg`.
- Badges: `.badge` variants for confidence (`Live prices`, `Estimated prices`, `Demo prices`), status, category.
- Inputs: `.input`, `.select`, `.input-paper`, `.select-paper`, labels as uppercase eyebrow micro-type.
- Mobile: compact header, full-screen menu, fixed bottom tab bar (Discover / Events / Search / Saved / Account) with
  safe-area padding; touch targets ≥ 40px.

## Motion

- **Homepage only:** GSAP hero entrance (masked line reveals, media clip reveal) and Lenis smooth scroll.
- **Across the app:** Motion `whileInView` reveals and animated price counters (`AnimatedPrice`).
- **Rules:** content is always visible without JS; `prefers-reduced-motion: reduce` disables all animation and smooth
  scroll; no scroll-jacking, no custom cursors, no forced loading overlays. The planner and portals avoid GSAP/Lenis.

## Pages

- `/` hero → quick search → numbered editorial sections → horizontal rail → category rows → date-ordered list →
  dark "complete event trips" band with real engine totals → budget calculator CTA → organizer strip → footer.
- `/plan/[slug]` sticky trip brief on the left, plan tabs + detailed breakdown + journey + swap editor + comparison
  table on the right.
- Portals use the same tokens in a quieter, table-first layout with a dark utility header.

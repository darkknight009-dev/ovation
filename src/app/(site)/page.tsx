import Image from "next/image";
import Link from "next/link";
import { getPublishedEvents, priceRange, toEventContext } from "@/lib/events";
import { formatDateIST, formatINR } from "@/lib/format";
import { brand } from "@/lib/brand";
import { CITIES } from "@/lib/engine/catalog";
import { generateTripPlans, suggestTripDates } from "@/lib/engine/plan";
import { EventCard, EventRow, type CardEvent } from "@/components/events/EventCard";
import { ScrollRail } from "@/components/events/ScrollRail";
import { BudgetQuickPlanner } from "@/components/events/BudgetQuickPlanner";
import { HeroIntro } from "@/components/motion/HeroIntro";
import { Reveal } from "@/components/motion/Reveal";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { IconArrowRight, IconArrowUpRight } from "@/components/ui/Icons";

export const dynamic = "force-dynamic";

const CATEGORY_COPY: Record<string, { title: string; note: string }> = {
  music: { title: "Music", note: "Arena nights, acoustic rooms and late sets" },
  festival: { title: "Festivals", note: "Multi-day line-ups worth the trip" },
  sport: { title: "Sport", note: "Stadium nights under the lights" },
  comedy: { title: "Comedy", note: "Open mics to headliners" },
  culture: { title: "Culture & Ideas", note: "Dance, design and big thinking" },
};

function toCard(e: Awaited<ReturnType<typeof getPublishedEvents>>[number]): CardEvent {
  return {
    slug: e.slug,
    title: e.title,
    subtitle: e.subtitle,
    imageUrl: e.imageUrl,
    imageAlt: e.imageAlt,
    startsAt: e.startsAt,
    category: { name: e.category.name, slug: e.category.slug },
    venue: { name: e.venue.name, cityName: e.venue.cityName },
    ticketTypes: e.ticketTypes,
  };
}

interface SampleTrip {
  slug: string;
  eventTitle: string;
  originName: string;
  cityName: string;
  nights: number;
  totalPaise: number;
  travelers: number;
  planLabel: string;
}

export default async function HomePage() {
  const events = await getPublishedEvents();
  const featured = events.filter((e) => e.isFeatured);
  const others = events.filter((e) => !e.isFeatured);
  const cityCount = new Set(events.map((e) => e.venue.city)).size;
  const heroFeature = featured[0] ?? events[0];
  const sideFeatures = featured.slice(1, 3);

  const categoryCounts = new Map<string, { name: string; slug: string; count: number }>();
  for (const e of events) {
    const prev = categoryCounts.get(e.category.slug);
    categoryCounts.set(e.category.slug, {
      name: e.category.name,
      slug: e.category.slug,
      count: (prev?.count ?? 0) + 1,
    });
  }

  // Real sample trips computed by the same deterministic engine the planner uses.
  const sampleTrips: SampleTrip[] = [];
  const sampleSpecs: Array<{ slug: string; origin: string; travelers: number }> = [
    { slug: "afterhours-arena-night-mumbai", origin: "chandigarh", travelers: 2 },
    { slug: "harbour-lights-festival-2027", origin: "delhi", travelers: 2 },
    { slug: "indie-wave-festival-pune", origin: "mumbai", travelers: 2 },
  ];
  for (const spec of sampleSpecs) {
    const ev = events.find((e) => e.slug === spec.slug);
    if (!ev) continue;
    try {
      const ctx = toEventContext(ev);
      const dates = suggestTripDates(ctx, spec.origin);
      const result = generateTripPlans(ctx, {
        eventId: ctx.id,
        originCity: spec.origin,
        travelers: spec.travelers,
        departDate: dates.departDate,
        returnDate: dates.returnDate,
        budgetPerPersonPaise: 2500000,
        maxTravelHours: null,
        transportPref: "any",
        hotelPref: "budget",
        foodPref: "mixed",
      });
      const plan = result.plans.find((p) => p.recommended) ?? result.plans[0];
      if (!plan) continue;
      const originCity = CITIES.find((c) => c.slug === spec.origin);
      sampleTrips.push({
        slug: ev.slug,
        eventTitle: ev.title,
        originName: originCity?.name ?? spec.origin,
        cityName: ev.venue.cityName,
        nights: plan.hotelNights,
        totalPaise: plan.totalPaise,
        travelers: spec.travelers,
        planLabel: plan.label,
      });
    } catch {
      // skip sample if not feasible
    }
  }

  const quickEvents = events.map((e) => ({
    slug: e.slug,
    title: e.title,
    cityName: e.venue.cityName,
    dateLabel: formatDateIST(e.startsAt),
    fromPaise: priceRange(e.ticketTypes).minPaise,
  }));
  const quickCities = CITIES.map((c) => ({ slug: c.slug, name: c.name }));

  return (
    <>
      <SmoothScroll />

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-ink text-paper">
        <HeroIntro className="container-x grid gap-10 pb-10 pt-10 lg:grid-cols-12 lg:gap-8 lg:pb-16 lg:pt-14">
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p data-hero-fade className="eyebrow flex items-center gap-2.5 text-signal">
                <span className="inline-block h-1.5 w-1.5 bg-signal" aria-hidden="true" />
                Music / Sport / Culture / Experiences
              </p>
              <h1 className="display-hero mt-6">
                <span className="block overflow-hidden py-[0.05em]">
                  <span data-hero-line className="block">
                    Your next
                  </span>
                </span>
                <span className="block overflow-hidden py-[0.05em]">
                  <span data-hero-line className="block text-signal">
                    Experience
                  </span>
                </span>
                <span className="block overflow-hidden py-[0.05em]">
                  <span data-hero-line className="block">
                    <span className="serif-accent normal-case">starts here.</span>
                  </span>
                </span>
              </h1>
            </div>
            <div className="mt-8 max-w-xl">
              <p data-hero-fade className="text-[15px] leading-relaxed text-paper/75 sm:text-base">
                The event is only the beginning. Find the moments worth travelling for. Plan the whole journey. Make
                every rupee count.
              </p>
              <div data-hero-fade className="mt-7 flex flex-wrap gap-3">
                <Link href="/events" className="btn btn-primary btn-lg">
                  Explore events <IconArrowRight className="h-4 w-4" />
                </Link>
                <Link href="#plan" className="btn btn-outline-paper btn-lg">
                  Plan your trip
                </Link>
              </div>
              <p data-hero-fade className="mt-5 text-xs text-paper/50">
                Free to plan · No account needed to try · Works as an installable app
              </p>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div data-hero-media className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-[4/5]">
              <Image
                src="/images/hero.jpg"
                alt="Crowd at a night festival under warm stage lights"
                fill
                priority
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 border border-paper/25 bg-ink p-4">
                <div>
                  <p className="eyebrow text-paper/55">Open for planning</p>
                  <p className="tnum mt-1.5 font-display text-2xl font-semibold">
                    {events.length} events · {cityCount} cities
                  </p>
                </div>
                <Link href="/events" className="btn btn-primary btn-sm shrink-0">
                  See what&apos;s on
                </Link>
              </div>
            </div>
            <p data-hero-chip className="mt-4 hidden text-right text-[11px] uppercase tracking-eyebrow text-paper/45 lg:block">
              Development preview — demo listings and estimated prices
            </p>
          </div>
        </HeroIntro>

        <div className="ticker-mask ticker-paused overflow-hidden border-y border-paper/15 py-3.5">
          <div className="ticker-track" aria-hidden="true">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-8">
                {["Mumbai", "Delhi NCR", "Bengaluru", "Pune", "Hyderabad", "Chandigarh", "Concerts", "Festivals", "Comedy", "Sport", "Culture"].map(
                  (item) => (
                    <span key={`${dup}-${item}`} className="flex items-center gap-8 font-display text-sm font-semibold uppercase tracking-[0.16em] text-paper/80">
                      {item}
                      <span className="inline-block h-1.5 w-1.5 rotate-45 bg-signal" />
                    </span>
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Quick search ---------- */}
      <section className="border-b border-ink/15 bg-paper">
        <div className="container-x flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
          <form action="/events" method="get" className="flex w-full max-w-2xl items-stretch" role="search" id="search">
            <label htmlFor="home-search" className="sr-only">
              Search events, cities or venues
            </label>
            <input
              id="home-search"
              name="q"
              type="search"
              placeholder="Search events, cities or venues"
              className="input h-12 rounded-none border-r-0 border-ink/30 text-[15px]"
            />
            <button type="submit" className="btn btn-ink btn-lg shrink-0 rounded-none">
              Search
            </button>
          </form>
          <p className="text-sm text-ink-60">
            Can&apos;t decide? <Link href="#plan" className="link-editorial font-medium text-ink">Start with your budget</Link>.
          </p>
        </div>
      </section>

      {/* ---------- 01 Featured ---------- */}
      <section className="container-x pt-16 lg:pt-24">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="num-tag">01 / Featured</p>
              <h2 className="display-section mt-3 max-w-2xl">
                Worth building a trip <span className="serif-accent">around.</span>
              </h2>
            </div>
            <Link href="/events" className="btn btn-outline btn-md">
              All events <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          {heroFeature ? (
            <Reveal className="lg:col-span-7">
              <EventCard event={toCard(heroFeature)} variant="feature" priority />
            </Reveal>
          ) : null}
          <div className="grid gap-8 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1 xl:grid-cols-2">
            {sideFeatures.map((e, i) => (
              <Reveal key={e.id} delay={0.08 * (i + 1)}>
                <EventCard event={toCard(e)} variant="poster" />
              </Reveal>
            ))}
            {featured[3] ? (
              <Reveal delay={0.24} className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
                <Link
                  href={`/events/${featured[3].slug}`}
                  className="group flex items-center justify-between gap-4 border border-ink/15 p-5 transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                >
                  <div>
                    <p className="eyebrow text-signal">{featured[3].category.name} · {formatDateIST(featured[3].startsAt)}</p>
                    <p className="mt-1.5 font-display text-xl font-semibold tracking-tight">{featured[3].title}</p>
                    <p className="mt-1 text-sm opacity-70">
                      {featured[3].venue.name} · {featured[3].venue.cityName}
                    </p>
                  </div>
                  <IconArrowUpRight className="h-5 w-5 shrink-0 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </Reveal>
            ) : null}
          </div>
        </div>
      </section>

      {/* ---------- 02 Rail ---------- */}
      <section className="container-x pt-16 lg:pt-24">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="num-tag">02 / Travel further</p>
              <h2 className="display-section mt-3">
                Events worth <span className="serif-accent">travelling for.</span>
              </h2>
            </div>
            <p className="max-w-xs text-sm text-ink-60">
              Scroll sideways. Each one works as a whole trip — ticket, travel, stay and food.
            </p>
          </div>
        </Reveal>
        <Reveal className="mt-10">
          <ScrollRail label="Events worth travelling for">
            {others.map((e) => (
              <EventCard key={e.id} event={toCard(e)} variant="rail" />
            ))}
          </ScrollRail>
        </Reveal>
      </section>

      {/* ---------- 03 Categories ---------- */}
      <section className="container-x pt-16 lg:pt-24">
        <Reveal>
          <p className="num-tag">03 / Explore by experience</p>
          <h2 className="display-section mt-3">
            Pick your <span className="serif-accent">night out.</span>
          </h2>
        </Reveal>
        <div className="mt-10 border-b border-ink/15">
          {[...categoryCounts.values()].map((c, i) => (
            <Reveal key={c.slug} delay={i * 0.04}>
              <Link
                href={`/events?category=${c.slug}`}
                className="group grid grid-cols-[36px_1fr_auto] items-center gap-4 border-t border-ink/15 px-2 py-4 transition-colors hover:bg-ink hover:text-paper sm:grid-cols-[56px_1fr_1fr_auto] sm:px-4 sm:py-5"
              >
                <span className="num-tag group-hover:text-signal">0{i + 1}</span>
                <span className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                  {CATEGORY_COPY[c.slug]?.title ?? c.name}
                </span>
                <span className="hidden text-sm text-ink-60 group-hover:text-paper/70 sm:block">
                  {CATEGORY_COPY[c.slug]?.note} · {c.count} event{c.count === 1 ? "" : "s"}
                </span>
                <IconArrowUpRight className="h-5 w-5 opacity-50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- On the calendar ---------- */}
      <section className="container-x pt-16 lg:pt-24">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="num-tag">04 / On the calendar</p>
              <h2 className="display-section mt-3">
                Next up, <span className="serif-accent">in date order.</span>
              </h2>
            </div>
            <Link href="/events" className="btn btn-outline btn-md">
              Browse all <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
        <div className="mt-8 border-b border-ink/15">
          {events.slice(0, 6).map((e) => (
            <Reveal key={e.id} y={14}>
              <EventRow event={toCard(e)} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- 05 Trip inspiration ---------- */}
      <section className="mt-20 bg-ink text-paper lg:mt-28">
        <div className="container-x grid gap-10 py-16 lg:grid-cols-12 lg:items-center lg:py-24">
          <Reveal className="lg:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden">
              <Image
                src="/images/editorial-singer.jpg"
                alt="Singer performing under red and blue stage light"
                fill
                sizes="(min-width:1024px) 40vw, 100vw"
                className="object-cover"
              />
            </div>
          </Reveal>
          <div className="lg:col-span-7">
            <Reveal>
              <p className="num-tag">05 / Complete event trips</p>
              <h2 className="display-section mt-3 max-w-xl text-paper">
                One weekend. One concert. <span className="serif-accent text-signal">One unforgettable city.</span>
              </h2>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-paper/70">
                These are real plans from our planning engine — ticket, return travel, a bed near the venue, food and
                local transport, added up for two people. Change one part and the total updates instantly.
              </p>
            </Reveal>
            <div className="mt-8 border-t border-paper/15">
              {sampleTrips.map((t, i) => (
                <Reveal key={t.slug} delay={i * 0.06}>
                  <Link
                    href={`/plan/${t.slug}?from=${encodeURIComponent(CITIES.find((c) => c.name === t.originName)?.slug ?? "chandigarh")}&t=${t.travelers}&budget=25000`}
                    className="group grid grid-cols-[1fr_auto] items-center gap-4 border-b border-paper/15 py-5 transition-colors hover:text-signal"
                  >
                    <div>
                      <p className="eyebrow text-paper/45">
                        {t.originName} → {t.cityName} · {t.nights} night{t.nights === 1 ? "" : "s"} · {t.travelers} people
                      </p>
                      <p className="mt-1.5 font-display text-xl font-semibold tracking-tight sm:text-2xl">{t.eventTitle}</p>
                    </div>
                    <div className="text-right">
                      <p className="tnum font-display text-xl font-semibold sm:text-2xl">{formatINR(t.totalPaise)}</p>
                      <p className="text-xs text-paper/50">{t.planLabel} · full trip</p>
                    </div>
                    <span className="sr-only">Plan this trip</span>
                  </Link>
                </Reveal>
              ))}
              {sampleTrips.length === 0 ? (
                <p className="py-5 text-sm text-paper/60">Pick any event and your starting city to generate a trip.</p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 06 Budget CTA ---------- */}
      <section id="plan" className="container-x scroll-mt-24 py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <Reveal className="lg:col-span-6">
            <p className="num-tag">06 / Know the real cost</p>
            <h2 className="display-section mt-3">
              The ticket is the easy part. <span className="serif-accent">What does the trip really cost?</span>
            </h2>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-60">
              Pick an event, tell us where you start and how many are going. We build three complete plans — lowest
              cost, balanced and comfortable — with transparent line items and honest price labels.
            </p>
          </Reveal>
          <Reveal className="lg:col-span-6" delay={0.08}>
            <BudgetQuickPlanner
              events={quickEvents}
              cities={quickCities}
              defaultOrigin="chandigarh"
            />
          </Reveal>
        </div>
      </section>

      {/* ---------- For organizers ---------- */}
      <section className="border-t border-ink/15 bg-paper-deep">
        <div className="container-x flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
          <div>
            <p className="eyebrow text-signal">For organizers & partners</p>
            <h2 className="display-title mt-2 max-w-2xl">
              Run events? Get discovered by people who are ready to travel for them.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/organizer" className="btn btn-ink btn-md">
              Organizer portal
            </Link>
            <Link href="/legal#partners" className="btn btn-outline btn-md">
              Partner with us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

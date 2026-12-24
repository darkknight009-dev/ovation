import Link from "next/link";
import type { Metadata } from "next";
import { getPublishedEvents, priceRange } from "@/lib/events";
import { formatDateIST, formatINR, rupeesToPaise, toISTDate } from "@/lib/format";
import { EventCard, type CardEvent } from "@/components/events/EventCard";
import { Reveal } from "@/components/motion/Reveal";
import { ParallaxImage } from "@/components/motion/ParallaxImage";
import { PosterMarquee } from "@/components/motion/PosterMarquee";
import { IconArrowRight, IconSearch } from "@/components/ui/Icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events worth travelling for",
  description: "Search and filter concerts, festivals, sport, comedy and culture across India. Every event becomes a complete trip plan.",
};

interface SearchParams {
  q?: string;
  category?: string;
  city?: string;
  month?: string;
  maxPrice?: string;
  sort?: string;
}

const SORTS = [
  { value: "soonest", label: "Soonest first" },
  { value: "price_asc", label: "Ticket price: low to high" },
  { value: "price_desc", label: "Ticket price: high to low" },
];

export default async function EventsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const category = (sp.category ?? "").trim();
  const city = (sp.city ?? "").trim();
  const month = (sp.month ?? "").trim();
  const maxPricePaise = rupeesToPaise(sp.maxPrice ?? "");
  const sort = SORTS.some((s) => s.value === sp.sort) ? (sp.sort as string) : "soonest";

  const all = await getPublishedEvents();

  // Options derived from real published events (no empty filter options).
  const categories = new Map<string, { slug: string; name: string; count: number }>();
  const cities = new Map<string, { slug: string; name: string; count: number }>();
  const months = new Map<string, { value: string; label: string; count: number }>();
  for (const e of all) {
    categories.set(e.category.slug, {
      slug: e.category.slug,
      name: e.category.name,
      count: (categories.get(e.category.slug)?.count ?? 0) + 1,
    });
    cities.set(e.venue.city, {
      slug: e.venue.city,
      name: e.venue.cityName,
      count: (cities.get(e.venue.city)?.count ?? 0) + 1,
    });
    const key = toISTDate(e.startsAt).slice(0, 7);
    months.set(key, {
      value: key,
      label: formatDateIST(e.startsAt).split(" ").slice(1).join(" "),
      count: (months.get(key)?.count ?? 0) + 1,
    });
  }

  let events = all.filter((e) => {
    if (category && e.category.slug !== category) return false;
    if (city && e.venue.city !== city) return false;
    if (month && !toISTDate(e.startsAt).startsWith(month)) return false;
    if (maxPricePaise !== null && priceRange(e.ticketTypes).minPaise > maxPricePaise) return false;
    if (q) {
      const hay = `${e.title} ${e.subtitle ?? ""} ${e.description} ${e.venue.name} ${e.venue.cityName} ${e.category.name}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  events = [...events].sort((a, b) => {
    if (sort === "price_asc") return priceRange(a.ticketTypes).minPaise - priceRange(b.ticketTypes).minPaise;
    if (sort === "price_desc") return priceRange(b.ticketTypes).minPaise - priceRange(a.ticketTypes).minPaise;
    return a.startsAt.getTime() - b.startsAt.getTime();
  });

  const hasFilters = !!(q || category || city || month || maxPricePaise !== null || sort !== "soonest");

  const hrefWith = (overrides: Partial<SearchParams>) => {
    const p = new URLSearchParams();
    const merged: SearchParams = { q, category, city, month, maxPrice: sp.maxPrice ?? "", sort, ...overrides };
    if (merged.q) p.set("q", merged.q);
    if (merged.category) p.set("category", merged.category);
    if (merged.city) p.set("city", merged.city);
    if (merged.month) p.set("month", merged.month);
    if (merged.maxPrice) p.set("maxPrice", merged.maxPrice);
    if (merged.sort && merged.sort !== "soonest") p.set("sort", merged.sort);
    const s = p.toString();
    return s ? `/events?${s}` : "/events";
  };

  const toCard = (e: (typeof all)[number]): CardEvent => ({
    slug: e.slug,
    title: e.title,
    subtitle: e.subtitle,
    imageUrl: e.imageUrl,
    imageAlt: e.imageAlt,
    startsAt: e.startsAt,
    category: { name: e.category.name, slug: e.category.slug },
    venue: { name: e.venue.name, cityName: e.venue.cityName },
    ticketTypes: e.ticketTypes,
  });

  return (
    <>
      <header className="relative isolate overflow-hidden bg-ink text-paper">
        <ParallaxImage
          src="/images/wide-crowd.jpg"
          alt=""
          className="absolute inset-0 -z-10"
          sizes="100vw"
          priority
          strength={44}
          dim={0.8}
        />
        <div className="container-x pb-10 pt-10 lg:pb-14 lg:pt-16">
          <p className="eyebrow text-signal">Event directory</p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <h1 className="display-section max-w-3xl text-paper">
              Find your next <span className="serif-accent">experience.</span>
            </h1>
            <p className="tnum text-sm text-paper/70" aria-live="polite">
              {events.length} of {all.length} event{all.length === 1 ? "" : "s"}
              {hasFilters ? " match your filters" : " across India"}
            </p>
          </div>
        </div>
        <div className="relative z-10 border-t border-paper/15 bg-ink/60">
          <PosterMarquee
            events={all.map((e) => ({ slug: e.slug, title: e.title, imageUrl: e.imageUrl, imageAlt: e.imageAlt }))}
            size="sm"
            duration={70}
            label="Event posters"
          />
        </div>
      </header>

      <section className="border-b border-ink/15">
        <div className="container-x pb-10 pt-8 lg:pb-12">
          {/* Category chips */}
          <div className="mt-8 flex flex-wrap gap-2" role="navigation" aria-label="Categories">
            <Link
              href={hrefWith({ category: "" })}
              className={`badge px-3 py-1.5 text-[11px] transition-colors ${
                !category ? "badge-solid" : "badge-ink hover:border-ink hover:text-ink"
              }`}
            >
              All
            </Link>
            {[...categories.values()].map((c) => (
              <Link
                key={c.slug}
                href={hrefWith({ category: category === c.slug ? "" : c.slug })}
                className={`badge px-3 py-1.5 text-[11px] transition-colors ${
                  category === c.slug ? "badge-solid" : "badge-ink hover:border-ink hover:text-ink"
                }`}
              >
                {c.name} <span className="opacity-60">{c.count}</span>
              </Link>
            ))}
          </div>

          {/* Filter form */}
          <form
            id="search"
            action="/events"
            method="get"
            className="mt-6 grid gap-4 border border-ink/15 bg-paper p-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end lg:p-5"
            role="search"
          >
            <div className="lg:col-span-4">
              <label htmlFor="f-q" className="label">
                Search
              </label>
              <div className="relative">
                <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-40" />
                <input
                  id="f-q"
                  name="q"
                  type="search"
                  defaultValue={q}
                  placeholder="Artist, event, city or venue"
                  className="input pl-9"
                />
              </div>
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="f-city" className="label">
                City
              </label>
              <select id="f-city" name="city" defaultValue={city} className="select">
                <option value="">All cities</option>
                {[...cities.values()].map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="f-month" className="label">
                Month
              </label>
              <select id="f-month" name="month" defaultValue={month} className="select">
                <option value="">Any month</option>
                {[...months.values()].map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label} ({m.count})
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="f-max" className="label">
                Ticket price
              </label>
              <select id="f-max" name="maxPrice" defaultValue={sp.maxPrice ?? ""} className="select">
                <option value="">Any price</option>
                <option value="1000">Up to ₹1,000</option>
                <option value="2000">Up to ₹2,000</option>
                <option value="5000">Up to ₹5,000</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="f-sort" className="label">
                Sort by
              </label>
              <select id="f-sort" name="sort" defaultValue={sort} className="select">
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            {category ? <input type="hidden" name="category" value={category} /> : null}
            <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-12">
              <button type="submit" className="btn btn-ink btn-md">
                Apply filters
              </button>
              {hasFilters ? (
                <Link href="/events" className="btn btn-ghost btn-md">
                  Clear all
                </Link>
              ) : null}
            </div>
          </form>
        </div>
      </section>

      <section className="container-x py-12 lg:py-16">
        {events.length === 0 ? (
          <div className="border border-ink/15 px-6 py-16 text-center">
            <p className="eyebrow text-signal">Nothing matches yet</p>
            <h2 className="display-title mt-3">No events fit those filters.</h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-ink-60">
              Try a different city or month, raise the ticket price, or clear the filters to see everything on the
              platform.
            </p>
            <Link href="/events" className="btn btn-ink btn-md mt-6">
              Clear filters
            </Link>
          </div>
        ) : (
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e, i) => (
              <Reveal key={e.id} delay={Math.min(i, 5) * 0.04}>
                <EventCard event={toCard(e)} variant="poster" priority={i < 3} />
              </Reveal>
            ))}
          </div>
        )}

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-ink/15 pt-8 sm:flex-row sm:items-center">
          <p className="tnum text-sm text-ink-60">
            Showing {events.length} event{events.length === 1 ? "" : "s"}
            {hasFilters ? ` · filters active` : ""}
          </p>
          <Link href="/#plan" className="btn btn-outline btn-md">
            Know your budget first <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}

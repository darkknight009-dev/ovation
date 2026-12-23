import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedEventBySlug, getRelatedEvents, toEventContext } from "@/lib/events";
import { formatDateIST, formatDateTimeIST, formatEventRange, formatINR } from "@/lib/format";
import { brand } from "@/lib/brand";
import { CITIES } from "@/lib/engine/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { EventCard, type CardEvent } from "@/components/events/EventCard";
import { TripCostPreview } from "@/components/events/TripCostPreview";
import { EventViewTracker } from "@/components/events/EventViewTracker";
import { Reveal } from "@/components/motion/Reveal";
import { SourceBadge } from "@/components/ui/badges";
import { IconArrowLeft, IconCalendar, IconClock, IconExternal, IconPin, IconTicket } from "@/components/ui/Icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublishedEventBySlug(slug);
  if (!event) return { title: "Event not found" };
  return {
    title: event.title,
    description: event.subtitle ?? event.description.slice(0, 155),
    openGraph: { images: [{ url: event.imageUrl, alt: event.imageAlt ?? event.title }] },
  };
}

const AVAILABILITY_LABEL: Record<string, string> = {
  available: "Available (demo)",
  limited: "Limited (demo)",
  sold_out: "Sold out",
  unknown: "Check with provider",
};

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getPublishedEventBySlug(slug);
  if (!event) notFound();

  const [related, user] = await Promise.all([
    getRelatedEvents(event.id, event.categoryId, event.venue.city, 3),
    getCurrentUser(),
  ]);

  const ctx = toEventContext(event);
  const cities = CITIES.map((c) => ({ slug: c.slug, name: c.name }));
  const defaultOrigin = user?.homeCity ?? "chandigarh";
  const sortedTickets = [...event.ticketTypes].sort((a, b) => a.pricePaise - b.pricePaise);
  const isMultiDay = formatDateIST(event.startsAt) !== formatDateIST(event.endsAt);
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${(event.venue.lng - 0.012).toFixed(4)}%2C${(event.venue.lat - 0.008).toFixed(4)}%2C${(event.venue.lng + 0.012).toFixed(4)}%2C${(event.venue.lat + 0.008).toFixed(4)}&layer=mapnik&marker=${event.venue.lat}%2C${event.venue.lng}`;
  const mapLink = `https://www.openstreetmap.org/?mlat=${event.venue.lat}&mlon=${event.venue.lng}#map=15/${event.venue.lat}/${event.venue.lng}`;

  const toCard = (e: (typeof related)[number]): CardEvent => ({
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
      <EventViewTracker event="event_view" slug={event.slug} props={{ city: event.venue.city, category: event.category.slug }} />

      <article>
        {/* Hero */}
        <header className="bg-ink text-paper">
          <div className="container-x pb-10 pt-8 lg:pb-14 lg:pt-10">
            <Link href="/events" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-eyebrow text-paper/60 transition-colors hover:text-paper">
              <IconArrowLeft className="h-4 w-4" /> All events
            </Link>
            <div className="mt-8 grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-signal-solid">{event.category.name}</span>
                  <span className="badge border-paper/30 text-paper/70">Demo listing</span>
                </div>
                <h1 className="display-section mt-5 max-w-3xl text-paper">{event.title}</h1>
                {event.subtitle ? <p className="mt-4 max-w-xl font-serif text-xl italic text-paper/75">{event.subtitle}</p> : null}
                <dl className="mt-8 grid gap-5 border-t border-paper/15 pt-6 sm:grid-cols-3">
                  <div>
                    <dt className="eyebrow flex items-center gap-2 text-paper/50">
                      <IconCalendar className="h-4 w-4" /> Date
                    </dt>
                    <dd className="mt-2 font-display text-lg font-medium leading-snug">{formatEventRange(ctx.startsAt, ctx.endsAt)}</dd>
                    <dd className="mt-1 text-sm text-paper/60">{formatDateIST(ctx.startsAt, { weekday: true })}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow flex items-center gap-2 text-paper/50">
                      <IconClock className="h-4 w-4" /> Time
                    </dt>
                    <dd className="tnum mt-2 font-display text-lg font-medium leading-snug">
                      {formatDateTimeIST(ctx.startsAt).split(" · ")[1]}
                    </dd>
                    <dd className="tnum mt-1 text-sm text-paper/60">
                      Ends {isMultiDay ? `${formatDateIST(ctx.endsAt, { weekday: true })} · ` : ""}
                      {formatDateTimeIST(ctx.endsAt).split(" · ")[1]}
                    </dd>
                  </div>
                  <div>
                    <dt className="eyebrow flex items-center gap-2 text-paper/50">
                      <IconPin className="h-4 w-4" /> Venue
                    </dt>
                    <dd className="mt-2 font-display text-lg font-medium leading-snug">{event.venue.name}</dd>
                    <dd className="mt-1 text-sm text-paper/60">
                      {event.venue.cityName}, {event.venue.state}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="lg:col-span-5">
                <div className="relative aspect-[4/5] overflow-hidden">
                  <Image
                    src={event.imageUrl}
                    alt={event.imageAlt ?? event.title}
                    fill
                    priority
                    sizes="(min-width:1024px) 40vw, 100vw"
                    className="object-cover"
                  />
                  <span className="absolute bottom-3 left-3 badge border-ink/20 bg-paper text-ink">
                    Photo: event mood image · Unsplash
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="container-x grid gap-12 py-12 lg:grid-cols-12 lg:py-16">
          {/* Main column */}
          <div className="lg:col-span-7">
            <section>
              <p className="num-tag">01 / About</p>
              <h2 className="display-title mt-3">What you&apos;re going for</h2>
              <div className="prose-editorial mt-5 max-w-2xl">
                {event.description.split("\n\n").map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </section>

            <section className="mt-12">
              <p className="num-tag">02 / Tickets</p>
              <h2 className="display-title mt-3">Ticket options</h2>
              <div className="mt-5 border border-ink/15">
                {sortedTickets.map((t, i) => {
                  const offerRef = `tkt:${event.id}:${i}`;
                  const outHref = `/r/${encodeURIComponent(offerRef)}`;
                  const soldOut = t.availability === "sold_out";
                  return (
                    <div
                      key={t.id}
                      className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-ink/15 p-4 last:border-b-0 sm:grid-cols-[1.4fr_1fr_auto] sm:gap-6 sm:p-5"
                    >
                      <div>
                        <h3 className="font-display text-lg font-semibold">{t.name}</h3>
                        <p className="mt-1 text-sm text-ink-60">{t.description}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="badge badge-ink">{AVAILABILITY_LABEL[t.availability] ?? "Check provider"}</span>
                        </div>
                      </div>
                      <div className="hidden text-sm text-ink-60 sm:block">
                        <p>Source: {event.source === "curated" ? "Curated demo event" : "Organizer listing"}</p>
                        <p className="mt-1">Updated {formatDateIST(event.lastSyncedAt.toISOString())}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className="tnum font-display text-xl font-semibold">{formatINR(t.pricePaise)}</span>
                        {soldOut ? (
                          <span className="badge badge-err">Sold out</span>
                        ) : (
                          <a href={outHref} className="btn btn-ink btn-sm" rel="nofollow">
                            Booking link <IconExternal className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-ink-60">
                Development preview: booking links record a referral click and open a notice page. No live ticket
                booking exists until an authorized ticketing partner is connected.
              </p>
            </section>

            <section className="mt-12">
              <p className="num-tag">03 / Venue</p>
              <h2 className="display-title mt-3">{event.venue.name}</h2>
              <p className="mt-2 max-w-xl text-sm text-ink-60">
                {event.venue.address} · {event.venue.cityName}, {event.venue.state}
              </p>
              <div className="mt-5 aspect-[16/9] border border-ink/15">
                <iframe
                  title={`Map of ${event.venue.name}`}
                  src={mapSrc}
                  className="h-full w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              </div>
              <a
                href={mapLink}
                target="_blank"
                rel="noopener noreferrer"
                className="link-editorial mt-3 inline-flex items-center gap-1.5 text-sm font-medium"
              >
                Open in OpenStreetMap <IconExternal className="h-3.5 w-3.5" />
              </a>
            </section>

            <section className="mt-12">
              <p className="num-tag">04 / Provenance</p>
              <h2 className="display-title mt-3">Where this listing comes from</h2>
              <dl className="mt-5 grid gap-x-8 gap-y-4 border-t border-ink/15 pt-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="label">Organizer</dt>
                  <dd>{event.organizer?.name ?? `${brand.name} editorial (curated demo)`}</dd>
                </div>
                <div>
                  <dt className="label">Source</dt>
                  <dd>
                    {event.source === "curated" ? "Curated demo listing" : event.source === "organizer" ? "Organizer submission" : "Platform listing"}
                    {event.sourceId ? ` · ${event.sourceId}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="label">Data confidence</dt>
                  <dd className="flex items-center gap-2">
                    <SourceBadge sourceType={event.confidence === "verified" ? "verified" : "demo"} />
                    <span className="text-ink-60">Not a live listing unless marked live</span>
                  </dd>
                </div>
                <div>
                  <dt className="label">Last updated</dt>
                  <dd>{formatDateTimeIST(event.lastSyncedAt.toISOString())}</dd>
                </div>
                <div>
                  <dt className="label">Currency & timezone</dt>
                  <dd>
                    {event.currency} · {event.timezone}
                  </dd>
                </div>
                <div>
                  <dt className="label">Ticket data</dt>
                  <dd className="flex items-center gap-2">
                    <IconTicket className="h-4 w-4 text-ink-40" /> Demo ticket prices · availability unverified
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Sidebar */}
          <aside id="plan" className="scroll-mt-28 lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <TripCostPreview event={ctx} cities={cities} defaultOrigin={defaultOrigin} slug={event.slug} />
              <div className="mt-4 border border-ink/15 p-5 text-sm">
                <p className="eyebrow text-ink-60">How planning works</p>
                <ol className="mt-3 space-y-2.5 text-ink-80">
                  <li className="flex gap-3">
                    <span className="num-tag">01</span> Tell us where you start, dates and budget.
                  </li>
                  <li className="flex gap-3">
                    <span className="num-tag">02</span> Compare three complete plans side by side.
                  </li>
                  <li className="flex gap-3">
                    <span className="num-tag">03</span> Swap travel or stay and watch the total update.
                  </li>
                  <li className="flex gap-3">
                    <span className="num-tag">04</span> Save the itinerary and book through partners.
                  </li>
                </ol>
              </div>
            </div>
          </aside>
        </div>
      </article>

      {related.length > 0 ? (
        <section className="border-t border-ink/15">
          <div className="container-x py-14 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="num-tag">Also worth the trip</p>
                <h2 className="display-section mt-3">
                  Make it a <span className="serif-accent">long weekend.</span>
                </h2>
              </div>
              <Link href="/events" className="btn btn-outline btn-md">
                All events
              </Link>
            </div>
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((e, i) => (
                <Reveal key={e.id} delay={i * 0.05}>
                  <EventCard event={toCard(e)} variant="poster" />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

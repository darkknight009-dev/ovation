import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageUser } from "@/lib/auth/session";
import { cityName, DEVELOPMENT_PROVIDERS } from "@/lib/engine/catalog";
import { ENGINE_DISCLAIMER } from "@/lib/engine/plan";
import type { GeneratedPlan } from "@/lib/engine/types";
import { formatDateIST, formatDateTimeIST, formatDuration, formatINR } from "@/lib/format";
import { ConfidenceBadge, SourceBadge } from "@/components/ui/badges";
import { DeleteTripButton, PrintButton } from "@/components/trips/TripActions";
import { ParallaxImage } from "@/components/motion/ParallaxImage";
import { IconAlert, IconExternal } from "@/components/ui/Icons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Itinerary" };

const PROVIDER_NAMES: Record<string, string> = Object.fromEntries(DEVELOPMENT_PROVIDERS.map((p) => [p.slug, p.name]));

export default async function TripDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/trips/${id}`);

  const trip = await prisma.tripPlan.findUnique({
    where: { id },
    include: {
      items: true,
      event: { include: { venue: true, category: true } },
    },
  });
  if (!trip || trip.userId !== user.id) notFound();

  let plan: GeneratedPlan | null = null;
  try {
    plan = JSON.parse(trip.resultJson) as GeneratedPlan;
  } catch {
    plan = null;
  }

  const event = trip.event;
  const venue = event.venue;
  const bufferMin = plan
    ? Math.round((event.startsAt.getTime() - Date.parse(plan.transport.outArriveAt)) / 60000)
    : 0;
  const bookingLinks = plan?.bookingLinks ?? [];

  return (
    <article>
      <header className="relative isolate overflow-hidden bg-ink text-paper">
        <ParallaxImage
          src={event.imageUrl}
          alt={event.imageAlt ?? event.title}
          className="absolute inset-0 -z-10"
          sizes="100vw"
          strength={42}
          dim={0.76}
          imgClassName="hero-zoom"
        />
        <div className="container-x relative z-10 pb-10 pt-8 lg:pb-14 lg:pt-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link href="/trips" className="text-xs font-semibold uppercase tracking-eyebrow text-paper/60 transition-colors hover:text-paper">
              ← All saved trips
            </Link>
            <div className="no-print flex flex-wrap items-center gap-2">
              <PrintButton className="btn btn-outline-paper btn-sm" />
              <DeleteTripButton tripId={trip.id} />
            </div>
          </div>
          <p className="eyebrow mt-7 text-signal">Your itinerary · saved {formatDateIST(trip.createdAt.toISOString(), { weekday: true })}</p>
          <h1 className="display-section mt-3 max-w-3xl text-paper">{event.title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="badge badge-signal-solid">{trip.label}</span>
            {plan ? <ConfidenceBadge confidence={plan.costConfidence} className="border-paper/40 text-paper/80" /> : null}
            <span className="badge border-paper/30 text-paper/70">{trip.travelers} traveller{trip.travelers === 1 ? "" : "s"}</span>
            <span className="badge border-paper/30 text-paper/70">
              {cityName(trip.originCity)} → {cityName(trip.destinationCity)}
            </span>
          </div>
        </div>
      </header>

      {!plan ? (
        <div className="container-x py-16">
          <div className="border border-err/40 bg-err/5 p-6 text-sm text-err">
            This saved itinerary could not be read. Delete it and create a new plan.
          </div>
        </div>
      ) : (
        <div className="container-x grid gap-10 py-10 lg:grid-cols-12 lg:py-14">
          {/* Main */}
          <div className="space-y-10 lg:col-span-7">
            <section className="grid gap-4 border border-ink/15 p-5 sm:grid-cols-3 sm:p-6">
              <div className="sm:col-span-2">
                <p className="eyebrow text-ink-60">Total for {trip.travelers} traveller{trip.travelers === 1 ? "" : "s"}</p>
                <p className="tnum mt-1 font-display text-4xl font-semibold leading-none tracking-tight">{formatINR(trip.totalPaise)}</p>
                <p className="tnum mt-2 text-sm text-ink-60">{formatINR(trip.perPersonPaise)} per person · snapshot at save time</p>
              </div>
              <div className="text-sm sm:text-right">
                <p className="text-ink-60">
                  {formatDateIST(`${trip.departDate}T12:00:00+05:30`, { weekday: true })}
                  <br />→ {formatDateIST(`${trip.returnDate}T12:00:00+05:30`, { weekday: true })}
                </p>
              </div>
            </section>

            <section>
              <h2 className="eyebrow text-signal">The journey</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="print-block border border-ink/15 p-4">
                  <p className="eyebrow text-ink-60">Outbound</p>
                  <p className="mt-2 text-sm font-semibold">{plan.transport.serviceName}</p>
                  <p className="tnum mt-1 text-sm">{formatDateTimeIST(plan.transport.outDepartAt, { weekday: true })}</p>
                  <p className="tnum text-sm">→ {formatDateTimeIST(plan.transport.outArriveAt, { weekday: true })}</p>
                  <p className="mt-2 text-xs text-ink-60">
                    {formatDuration(plan.transport.travelHours)} · {plan.transport.operator}
                  </p>
                </div>
                <div className="print-block border border-ink/15 p-4">
                  <p className="eyebrow text-ink-60">Return</p>
                  <p className="mt-2 text-sm font-semibold">{plan.transport.serviceName}</p>
                  <p className="tnum mt-1 text-sm">{formatDateTimeIST(plan.transport.retDepartAt, { weekday: true })}</p>
                  <p className="tnum text-sm">→ {formatDateTimeIST(plan.transport.retArriveAt, { weekday: true })}</p>
                  <p className="mt-2 text-xs text-ink-60">Round-trip fare estimated from the same rate each way</p>
                </div>
                <div className="print-block border border-ink/15 p-4">
                  <p className="eyebrow text-ink-60">Event</p>
                  <p className="mt-2 text-sm font-semibold">
                    <Link href={`/events/${event.slug}`} className="link-editorial">
                      {event.title}
                    </Link>
                  </p>
                  <p className="tnum mt-1 text-sm">{formatDateTimeIST(event.startsAt.toISOString(), { weekday: true })}</p>
                  <p className="tnum text-sm">ends {formatDateTimeIST(event.endsAt.toISOString(), { weekday: true })}</p>
                  <p className="mt-2 text-xs text-ink-60">
                    {venue.name}, {venue.address}
                  </p>
                  <p className="mt-2 text-xs text-ink-60">
                    Ticket: {plan.ticket.name} × {plan.ticket.count} · <SourceBadge sourceType={plan.ticket.sourceType} />
                  </p>
                </div>
                <div className="print-block border border-ink/15 p-4">
                  <p className="eyebrow text-ink-60">Stay & local</p>
                  {plan.hotel ? (
                    <>
                      <p className="mt-2 text-sm font-semibold">{plan.hotel.name}</p>
                      <p className="text-xs text-ink-60">
                        {plan.hotel.area} · {plan.hotel.rating.toFixed(1)}★ · {plan.hotel.distanceKm} km from the venue
                      </p>
                      <p className="tnum mt-1 text-sm">
                        {plan.hotel.nights} night{plan.hotel.nights === 1 ? "" : "s"} × {plan.hotel.rooms} room
                        {plan.hotel.rooms === 1 ? "" : "s"}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-sm">No stay needed — day trip.</p>
                  )}
                  <p className="mt-2 text-xs text-ink-60">
                    Local transport: {plan.localTransport.detail} (est. {formatINR(plan.localTransport.totalPaise)})
                  </p>
                  <p className="text-xs text-ink-60">
                    Food: {plan.food.detail} · {plan.food.days} day{plan.food.days === 1 ? "" : "s"} (est. {formatINR(plan.food.totalPaise)})
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="eyebrow text-signal">What you&apos;ll spend</h2>
              <ul className="mt-4">
                {trip.items.map((item) => (
                  <li key={item.id} className="grid grid-cols-[1fr_auto] gap-3 border-t border-ink/15 py-3">
                    <div>
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="mt-0.5 text-xs text-ink-60">{item.detail}</p>
                    </div>
                    <div className="text-right">
                      <p className="tnum text-sm font-semibold">{formatINR(item.pricePaise)}</p>
                      <div className="mt-1">
                        <SourceBadge sourceType={item.sourceType as GeneratedPlan["components"][number]["sourceType"]} />
                      </div>
                    </div>
                  </li>
                ))}
                <li className="flex items-center justify-between border-t-2 border-ink pt-3">
                  <span className="font-display text-lg font-semibold">Total</span>
                  <span className="tnum font-display text-xl font-semibold">{formatINR(trip.totalPaise)}</span>
                </li>
                <li className="flex items-center justify-between text-sm text-ink-60">
                  <span>Per person</span>
                  <span className="tnum font-semibold text-ink">{formatINR(trip.perPersonPaise)}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="eyebrow text-signal">Reminders</h2>
              <ul className="mt-4 space-y-2.5 text-sm text-ink-80">
                <li className="flex gap-2.5">
                  <span className="text-signal">—</span> Your plan lands {formatDuration(bufferMin / 60)} before the event starts. Aim to
                  reach the venue at least 60 minutes early.
                </li>
                <li className="flex gap-2.5">
                  <span className="text-signal">—</span> Carry a photo ID that matches your ticket name.
                </li>
                <li className="flex gap-2.5">
                  <span className="text-signal">—</span> Fares and ticket prices were estimated when you saved this trip. Recheck
                  them with the provider before you pay.
                </li>
                <li className="flex gap-2.5">
                  <span className="text-signal">—</span> This page opens offline after one visit — the numbers stay as saved.
                </li>
              </ul>
            </section>
          </div>

          {/* Aside */}
          <aside className="space-y-6 lg:col-span-5">
            <div className="border border-ink/15">
              <div className="relative aspect-[16/10]">
                <Image src={event.imageUrl} alt={event.imageAlt ?? event.title} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
              </div>
              <div className="p-5">
                <p className="eyebrow text-signal">{event.category.name} · {formatDateIST(event.startsAt.toISOString())}</p>
                <h2 className="mt-1.5 font-display text-xl font-semibold">{event.title}</h2>
                <p className="mt-1 text-sm text-ink-60">
                  {venue.name} · {venue.cityName}, {venue.state}
                </p>
                <Link href={`/events/${event.slug}`} className="btn btn-outline btn-sm mt-4">
                  View event page
                </Link>
              </div>
            </div>

            {bookingLinks.length > 0 ? (
              <div className="no-print border border-ink/15 p-5">
                <h2 className="eyebrow text-ink-60">Continue to booking</h2>
                <p className="mt-2 text-xs text-ink-60">
                  These are development providers. Links record a referral click and open a notice page — no live booking
                  exists yet.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  {bookingLinks.map((l) => (
                    <a
                      key={l.offerRef}
                      href={`${l.url}?trip=${trip.id}`}
                      rel="nofollow"
                      className="flex items-center justify-between gap-3 border border-ink/20 px-4 py-2.5 text-sm font-medium transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                    >
                      <span>{l.label}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs opacity-70">
                        {PROVIDER_NAMES[l.providerSlug] ?? "Partner"} <IconExternal className="h-3 w-3" />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="border border-ink/15 bg-paper-deep p-5 text-xs leading-relaxed text-ink-70">
              <p className="flex items-start gap-2 font-semibold text-ink">
                <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" /> Saved snapshot — not live prices
              </p>
              <p className="mt-2">
                This itinerary was generated on {formatDateTimeIST(trip.createdAt.toISOString())} from development data.
                Always confirm prices and availability with the provider.
              </p>
              <p className="mt-2">{ENGINE_DISCLAIMER}</p>
            </div>
          </aside>
        </div>
      )}
    </article>
  );
}

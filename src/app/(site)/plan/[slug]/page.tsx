import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedEventBySlug, toEventContext } from "@/lib/events";
import { formatDateTimeIST, formatEventRange } from "@/lib/format";
import { CITIES } from "@/lib/engine/catalog";
import { getCurrentUser } from "@/lib/auth/session";
import { TripPlanner } from "@/components/planner/TripPlanner";
import { ParallaxImage } from "@/components/motion/ParallaxImage";
import { IconArrowLeft } from "@/components/ui/Icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublishedEventBySlug(slug);
  return { title: event ? `Plan your trip — ${event.title}` : "Trip planner" };
}

export default async function PlanPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string; t?: string; budget?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const event = await getPublishedEventBySlug(slug);
  if (!event) notFound();

  const user = await getCurrentUser();
  const cities = CITIES.map((c) => ({ slug: c.slug, name: c.name }));

  const requestedOrigin = (sp.from ?? "").toLowerCase();
  const defaultOrigin = cities.some((c) => c.slug === requestedOrigin)
    ? requestedOrigin
    : (user?.homeCity && cities.some((c) => c.slug === user.homeCity) ? user.homeCity : "chandigarh");
  const tNum = Number(sp.t);
  const defaultTravelers = Number.isFinite(tNum) && tNum >= 1 && tNum <= 12 ? Math.floor(tNum) : 2;
  const budgetDigits = (sp.budget ?? "").replace(/[^0-9]/g, "").slice(0, 7);

  const ctx = toEventContext(event);

  return (
    <>
      <header className="relative isolate overflow-hidden bg-ink text-paper">
        <ParallaxImage
          src={event.imageUrl}
          alt={event.imageAlt ?? event.title}
          className="absolute inset-0 -z-10"
          sizes="100vw"
          priority
          strength={40}
          dim={0.76}
          imgClassName="hero-zoom"
        />
        <div className="container-x relative z-10 pb-8 pt-6 lg:pb-12 lg:pt-8">
          <Link
            href={`/events/${event.slug}`}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-eyebrow text-paper/65 transition-colors hover:text-paper"
          >
            <IconArrowLeft className="h-4 w-4" /> Back to event
          </Link>
          <div className="mt-6 max-w-4xl">
            <p className="eyebrow text-signal">Trip planner</p>
            <h1 className="display-section mt-3 max-w-3xl text-paper">
              Plan the whole journey to <span className="serif-accent">{event.title}.</span>
            </h1>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-paper/75">
              <span>{formatEventRange(ctx.startsAt, ctx.endsAt)}</span>
              <span>{event.venue.name}, {event.venue.cityName}</span>
              <span>Starts {formatDateTimeIST(ctx.startsAt).split(" · ")[1]}</span>
            </p>
          </div>
        </div>
      </header>

      <section className="container-x py-8 lg:py-12">
        <TripPlanner
          event={ctx}
          eventSlug={event.slug}
          cities={cities}
          defaultOrigin={defaultOrigin}
          defaultTravelers={defaultTravelers}
          defaultBudgetRupees={budgetDigits}
          isAuthenticated={!!user}
        />
      </section>

      <section className="border-t border-ink/15 bg-paper-deep">
        <div className="container-x grid gap-8 py-12 sm:grid-cols-3">
          <div>
            <p className="eyebrow text-signal">How totals work</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-80">
              Every plan adds six line items: ticket, return travel, stay (if you need a night), food, local transport
              and a 5% buffer. Nothing is hidden inside a single number.
            </p>
          </div>
          <div>
            <p className="eyebrow text-signal">Price labels</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-80">
              <strong>Estimated</strong> means calculated from our development pricing model. <strong>Demo</strong> means
              sample event pricing. <strong>Live</strong> only appears when a real provider returns a live price.
            </p>
          </div>
          <div>
            <p className="eyebrow text-signal">Why three plans</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-80">
              The saver plan minimises cost. The balanced plan weighs cost, travel time and comfort. The comfort plan
              spends more on faster travel, a closer stay and better seats — but never breaks a budget you set.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

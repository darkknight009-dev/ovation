import Image from "next/image";
import Link from "next/link";
import { dayPartsIST, formatDateIST, formatINR } from "@/lib/format";
import { IconArrowRight, IconArrowUpRight } from "@/components/ui/Icons";

export interface CardEvent {
  slug: string;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  imageAlt?: string | null;
  startsAt: Date | string;
  category: { name: string; slug: string };
  venue: { name: string; cityName: string };
  ticketTypes: Array<{ pricePaise: number }>;
}

function iso(d: Date | string): string {
  return typeof d === "string" ? d : d.toISOString();
}

function minPrice(event: CardEvent): number {
  return event.ticketTypes.reduce((m, t) => Math.min(m, t.pricePaise), Number.POSITIVE_INFINITY);
}

export function EventCard({
  event,
  variant = "poster",
  priority = false,
}: {
  event: CardEvent;
  variant?: "poster" | "feature" | "rail";
  priority?: boolean;
}) {
  const startsAt = iso(event.startsAt);
  const min = minPrice(event);

  if (variant === "feature") {
    return (
      <article className="group">
        <Link href={`/events/${event.slug}`} className="block">
          <div className="poster-frame aspect-[16/11]">
            <Image
              src={event.imageUrl}
              alt={event.imageAlt ?? event.title}
              fill
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-cover"
              priority={priority}
            />
            <div className="absolute left-3 top-3 flex flex-wrap gap-2">
              <span className="badge badge-solid">{event.category.name}</span>
              <span className="badge border-ink/20 bg-paper text-ink">{formatDateIST(startsAt, { weekday: true })}</span>
            </div>
          </div>
          <div className="pt-4">
            <div className="flex items-start justify-between gap-6">
              <h3 className="font-display text-[26px] font-semibold leading-[1.05] tracking-tight transition-colors group-hover:text-signal sm:text-[32px]">
                {event.title}
              </h3>
              <IconArrowUpRight className="mt-2 h-5 w-5 shrink-0 text-ink-40 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal" />
            </div>
            {event.subtitle ? <p className="mt-2 max-w-xl text-[15px] text-ink-60">{event.subtitle}</p> : null}
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-60">
              <span>
                {event.venue.name} · {event.venue.cityName}
              </span>
              <span className="tnum font-medium text-ink">From {formatINR(min)}</span>
            </p>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className={`group ${variant === "rail" ? "w-[78vw] max-w-[330px] shrink-0 sm:w-[320px]" : ""}`}>
      <Link href={`/events/${event.slug}`} className="block">
        <div className="poster-frame aspect-[4/5]">
          <Image
            src={event.imageUrl}
            alt={event.imageAlt ?? event.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 90vw"
            className="object-cover"
            priority={priority}
          />
          <span className="absolute left-3 top-3 badge badge-solid">{event.category.name}</span>
          <span className="absolute right-3 top-3 badge border-ink/20 bg-paper text-ink">
            {dayPartsIST(startsAt).day} {dayPartsIST(startsAt).month}
          </span>
        </div>
        <div className="pt-3.5">
          <div className="flex items-start justify-between gap-4">
            <h3 className="font-display text-xl font-semibold leading-tight tracking-tight transition-colors group-hover:text-signal">
              {event.title}
            </h3>
            <IconArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-ink-40 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal" />
          </div>
          <p className="mt-1 text-sm text-ink-60">
            {event.venue.name} · {event.venue.cityName}
          </p>
          <p className="mt-2 text-sm">
            <span className="tnum font-medium">From {formatINR(min)}</span>
            <span className="text-ink-40"> · demo listing</span>
          </p>
        </div>
      </Link>
    </article>
  );
}

export function EventRow({ event }: { event: CardEvent }) {
  const startsAt = iso(event.startsAt);
  const p = dayPartsIST(startsAt);
  const min = minPrice(event);
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group row-hover grid grid-cols-[56px_1fr_auto] items-center gap-4 border-t border-ink/15 px-2 py-5 sm:grid-cols-[76px_1.5fr_1fr_auto] sm:gap-6 sm:px-3"
    >
      <div className="flex flex-col leading-none">
        <span className="font-display text-[32px] font-semibold tracking-tight">{p.day}</span>
        <span className="eyebrow mt-1 text-ink-60">
          {p.weekday} · {p.month}
        </span>
      </div>
      <div className="min-w-0">
        <span className="eyebrow text-signal">{event.category.name}</span>
        <h3 className="mt-1 truncate font-display text-lg font-semibold tracking-tight transition-colors group-hover:text-signal sm:text-xl">
          {event.title}
        </h3>
      </div>
      <div className="hidden text-sm text-ink-60 sm:block">
        <div>{event.venue.name}</div>
        <div>
          {event.venue.cityName} · {p.time} IST
        </div>
      </div>
      <div className="flex items-center gap-3 text-right">
        <div>
          <div className="tnum text-sm font-semibold">From {formatINR(min)}</div>
          <div className="hidden text-xs text-ink-40 sm:block">demo listing</div>
        </div>
        <IconArrowRight className="h-4 w-4 text-ink-40 transition-transform group-hover:translate-x-1 group-hover:text-signal" />
      </div>
    </Link>
  );
}

// Server-side event queries and serializers.
import "server-only";
import { prisma } from "@/lib/prisma";
import type { EventContext, SourceType } from "@/lib/engine/types";

const EVENT_INCLUDE = {
  venue: true,
  category: true,
  ticketTypes: { orderBy: { sortOrder: "asc" as const } },
  organizer: { select: { id: true, name: true, slug: true } },
};

export type EventWithRelations = Awaited<ReturnType<typeof getEventBySlug>> extends infer T
  ? NonNullable<T>
  : never;

export async function getEventBySlug(slug: string) {
  return prisma.event.findUnique({ where: { slug }, include: EVENT_INCLUDE });
}

export async function getPublishedEventBySlug(slug: string) {
  return prisma.event.findFirst({ where: { slug, status: "PUBLISHED" }, include: EVENT_INCLUDE });
}

export async function getPublishedEvents() {
  return prisma.event.findMany({
    where: { status: "PUBLISHED" },
    include: EVENT_INCLUDE,
    orderBy: { startsAt: "asc" },
  });
}

export async function getRelatedEvents(eventId: string, categoryId: string, venueCity: string, limit = 3) {
  const sameCity = await prisma.event.findMany({
    where: { status: "PUBLISHED", id: { not: eventId }, venue: { city: venueCity } },
    include: EVENT_INCLUDE,
    orderBy: { startsAt: "asc" },
    take: limit,
  });
  if (sameCity.length >= limit) return sameCity;
  const more = await prisma.event.findMany({
    where: { status: "PUBLISHED", id: { not: eventId, notIn: sameCity.map((e) => e.id) }, categoryId },
    include: EVENT_INCLUDE,
    orderBy: { startsAt: "asc" },
    take: limit - sameCity.length,
  });
  return [...sameCity, ...more];
}

type TicketLike = { name: string; description: string | null; pricePaise: number };

export function priceRange(ticketTypes: TicketLike[]): { minPaise: number; maxPaise: number } {
  if (ticketTypes.length === 0) return { minPaise: 0, maxPaise: 0 };
  let min = ticketTypes[0].pricePaise;
  let max = ticketTypes[0].pricePaise;
  for (const t of ticketTypes) {
    if (t.pricePaise < min) min = t.pricePaise;
    if (t.pricePaise > max) max = t.pricePaise;
  }
  return { minPaise: min, maxPaise: max };
}

function mapTicketSource(confidence: string): SourceType {
  if (confidence === "verified") return "verified";
  if (confidence === "live_provider") return "live_provider";
  return "demo";
}

/** Convert a DB event (with venue + ticket types) to the pure engine context. */
export function toEventContext(event: {
  id: string;
  city?: string;
  title: string;
  confidence: string;
  startsAt: Date;
  endsAt: Date;
  venue: { name: string; city: string; lat: number; lng: number };
  ticketTypes: Array<{ name: string; description?: string | null; pricePaise: number }>;
}): EventContext {
  return {
    id: event.id,
    title: event.title,
    city: event.venue.city,
    venueName: event.venue.name,
    venueLat: event.venue.lat,
    venueLng: event.venue.lng,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    ticketTypes: event.ticketTypes.map((t) => ({
      name: t.name,
      description: t.description ?? undefined,
      pricePaise: t.pricePaise,
      sourceType: mapTicketSource(event.confidence),
    })),
    ticketSourceType: mapTicketSource(event.confidence),
  };
}

export { EVENT_INCLUDE };

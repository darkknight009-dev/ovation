import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { EVENT_INCLUDE, priceRange } from "@/lib/events";
import { getCurrentUser, hasPermission, isSameOriginRequest, organizerOrg } from "@/lib/auth/session";
import { eventInputSchema, firstZodError } from "@/lib/validation";
import { logAudit, trackEvent } from "@/lib/analytics";
import { slugify } from "@/lib/slug";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim().slice(0, 80) ?? "";
  const category = url.searchParams.get("category")?.trim().slice(0, 40) ?? "";
  const city = url.searchParams.get("city")?.trim().slice(0, 40) ?? "";

  const where: Prisma.EventWhereInput = { status: "PUBLISHED" };
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { subtitle: { contains: q } },
      { venue: { name: { contains: q } } },
      { venue: { cityName: { contains: q } } },
    ];
  }
  if (category) where.category = { slug: category };
  if (city) where.venue = { city };

  const events = await prisma.event.findMany({
    where,
    include: EVENT_INCLUDE,
    orderBy: { startsAt: "asc" },
    take: 100,
  });

  return NextResponse.json({
    data: events.map((e) => ({
      id: e.id,
      slug: e.slug,
      title: e.title,
      category: e.category.name,
      venue: e.venue.name,
      city: e.venue.cityName,
      startsAt: e.startsAt.toISOString(),
      endsAt: e.endsAt.toISOString(),
      priceFromPaise: priceRange(e.ticketTypes).minPaise,
      confidence: e.confidence,
      isFeatured: e.isFeatured,
      source: e.source,
    })),
    meta: { count: events.length, currency: "INR" },
  });
}

export async function POST(req: Request) {
  if (!(await isSameOriginRequest(req))) {
    return NextResponse.json({ error: "Bad request origin." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const isPlatformAdmin = hasPermission(user, "events.publish");
  const org = organizerOrg(user);
  const canOrganizer = !!org && hasPermission(user, "events.create");
  if (!isPlatformAdmin && !canOrganizer) {
    return NextResponse.json({ error: "You do not have permission to create events." }, { status: 403 });
  }

  const limit = rateLimit(clientKey(req, "event-create"), 30, 60 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });

  const body = await req.json().catch(() => null);
  const parsed = eventInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
  }
  const data = parsed.data;

  const startsAt = new Date(data.startsAt);
  const endsAt = new Date(data.endsAt);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    return NextResponse.json({ error: "Enter valid start and end times." }, { status: 400 });
  }
  if (endsAt.getTime() <= startsAt.getTime()) {
    return NextResponse.json({ error: "The end time must be after the start time." }, { status: 400 });
  }

  const [category, venue] = await Promise.all([
    prisma.eventCategory.findUnique({ where: { slug: data.categorySlug } }),
    prisma.venue.findUnique({ where: { id: data.venueId } }),
  ]);
  if (!category) return NextResponse.json({ error: "Unknown category." }, { status: 400 });
  if (!venue) return NextResponse.json({ error: "Choose a valid venue." }, { status: 400 });

  // Unique slug
  let slug = slugify(data.title);
  const baseSlug = slug;
  for (let i = 2; i < 50; i++) {
    const exists = await prisma.event.findUnique({ where: { slug } });
    if (!exists) break;
    slug = `${baseSlug}-${i}`;
  }

  const publishNow = isPlatformAdmin && data.publish === true;
  const status = publishNow ? "PUBLISHED" : "SUBMITTED";
  const organizerOrgId = isPlatformAdmin ? org?.id ?? null : org!.id;

  const event = await prisma.$transaction(async (tx) => {
    return tx.event.create({
      data: {
        slug,
        title: data.title,
        subtitle: data.subtitle || null,
        description: data.description,
        imageUrl: data.imageUrl,
        imageAlt: data.imageAlt || data.title,
        categoryId: category.id,
        venueId: venue.id,
        organizerOrgId,
        startsAt,
        endsAt,
        status,
        isFeatured: isPlatformAdmin ? !!data.isFeatured : false,
        source: isPlatformAdmin ? "platform" : "organizer",
        sourceId: null,
        confidence: "demo",
        lastSyncedAt: new Date(),
        ticketTypes: {
          create: data.tickets.map((t, i) => ({
            name: t.name,
            description: t.description || null,
            pricePaise: Math.round(t.priceRupees * 100),
            availability: "available",
            sortOrder: i,
          })),
        },
      },
    });
  });

  await logAudit(user.id, "event.create", "event", event.id, `${event.slug} (${status})`);
  await trackEvent("event_created", { userId: user.id, props: { eventId: event.id, status } });

  return NextResponse.json({ event: { id: event.id, slug: event.slug, status: event.status } }, { status: 201 });
}

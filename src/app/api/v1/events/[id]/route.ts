import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hasPermission, isSameOriginRequest, organizerOrg } from "@/lib/auth/session";
import { eventInputSchema, firstZodError } from "@/lib/validation";
import { logAudit } from "@/lib/analytics";

async function loadEvent(id: string) {
  return prisma.event.findUnique({ where: { id }, include: { ticketTypes: true } });
}

function isPlatformAdmin(permissions: string[]): boolean {
  return permissions.includes("events.publish");
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSameOriginRequest(req))) {
    return NextResponse.json({ error: "Bad request origin." }, { status: 403 });
  }
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const event = await loadEvent(id);
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });

  const admin = isPlatformAdmin(user.permissions);
  const org = organizerOrg(user);
  const isOwner = !!org && event.organizerOrgId === org.id && hasPermission(user, "events.update");
  if (!admin && !isOwner) {
    return NextResponse.json({ error: "You cannot edit this event." }, { status: 403 });
  }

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

  // Organizer edits go back to moderation; admins can publish immediately.
  let nextStatus = event.status;
  if (!admin) {
    nextStatus = "SUBMITTED";
  } else if (data.publish === true) {
    nextStatus = "PUBLISHED";
  }

  await prisma.$transaction(async (tx) => {
    await tx.event.update({
      where: { id },
      data: {
        title: data.title,
        subtitle: data.subtitle || null,
        description: data.description,
        imageUrl: data.imageUrl,
        imageAlt: data.imageAlt || data.title,
        categoryId: category.id,
        venueId: venue.id,
        startsAt,
        endsAt,
        status: nextStatus,
        isFeatured: admin ? !!data.isFeatured : event.isFeatured,
        lastSyncedAt: new Date(),
      },
    });
    await tx.ticketType.deleteMany({ where: { eventId: id } });
    for (let i = 0; i < data.tickets.length; i++) {
      const t = data.tickets[i];
      await tx.ticketType.create({
        data: {
          eventId: id,
          name: t.name,
          description: t.description || null,
          pricePaise: Math.round(t.priceRupees * 100),
          availability: "available",
          sortOrder: i,
        },
      });
    }
  });

  await logAudit(user.id, "event.update", "event", id, `${event.slug} -> ${nextStatus}`);
  return NextResponse.json({ event: { id, slug: event.slug, status: nextStatus } });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isSameOriginRequest(req))) {
    return NextResponse.json({ error: "Bad request origin." }, { status: 403 });
  }
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!hasPermission(user, "events.delete")) {
    return NextResponse.json({ error: "You do not have permission to delete events." }, { status: 403 });
  }
  const event = await loadEvent(id);
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  await prisma.event.delete({ where: { id } });
  await logAudit(user.id, "event.delete", "event", id, event.slug);
  return NextResponse.json({ ok: true });
}

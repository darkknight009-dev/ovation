import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, organizerOrg, requirePageUser } from "@/lib/auth/session";
import { EventForm, type EventFormValues } from "@/components/portal/EventForm";
import { EventStatusBadge } from "@/components/ui/badges";
import { LOCAL_IMAGES } from "@/lib/local-images";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit event" };

export default async function OrganizerEditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/organizer/events/${id}`);
  const org = organizerOrg(user);
  if (!org) redirect("/account?denied=1");
  if (!hasPermission(user, "events.update")) redirect("/account?denied=1");

  const [event, categories, venues] = await Promise.all([
    prisma.event.findUnique({ where: { id }, include: { ticketTypes: { orderBy: { sortOrder: "asc" } } } }),
    prisma.eventCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.venue.findMany({ orderBy: { cityName: "asc" } }),
  ]);

  // Organization-scoped access: an organizer can never open another organizer's event.
  if (!event || event.organizerOrgId !== org.id) notFound();

  const initial: EventFormValues = {
    id: event.id,
    title: event.title,
    subtitle: event.subtitle ?? "",
    description: event.description,
    categorySlug: categories.find((c) => c.id === event.categoryId)?.slug ?? "music",
    venueId: event.venueId,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    imageUrl: event.imageUrl,
    imageAlt: event.imageAlt ?? "",
    isFeatured: event.isFeatured,
    status: event.status,
    tickets: event.ticketTypes.map((t) => ({
      name: t.name,
      description: t.description ?? "",
      priceRupees: String(t.pricePaise / 100),
    })),
  };

  return (
    <div>
      <Link href="/organizer" className="text-xs font-semibold uppercase tracking-eyebrow text-ink-60 hover:text-ink">
        ← My events
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="display-title">Edit event</h1>
        <EventStatusBadge status={event.status} />
      </div>
      <p className="mt-2 max-w-2xl text-sm text-ink-60">
        Saving changes sends a published event back to the moderation queue. You cannot edit events that belong to other
        organizers.
      </p>
      <div className="mt-8">
        <EventForm
          mode="organizer"
          initial={initial}
          categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
          venues={venues.map((v) => ({ id: v.id, name: v.name, cityName: v.cityName }))}
          imageOptions={LOCAL_IMAGES}
        />
      </div>
    </div>
  );
}

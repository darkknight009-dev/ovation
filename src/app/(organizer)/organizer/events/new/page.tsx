import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, organizerOrg, requirePageUser } from "@/lib/auth/session";
import { EventForm } from "@/components/portal/EventForm";
import { LOCAL_IMAGES } from "@/lib/local-images";

export const metadata: Metadata = { title: "Submit an event" };

export default async function OrganizerNewEventPage() {
  const user = await requirePageUser("/organizer/events/new");
  const org = organizerOrg(user);
  if (!org) redirect("/account?denied=1");
  if (!hasPermission(user, "events.create")) redirect("/account?denied=1");

  const [categories, venues] = await Promise.all([
    prisma.eventCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.venue.findMany({ orderBy: { cityName: "asc" } }),
  ]);

  return (
    <div>
      <p className="eyebrow text-signal">Organizer · {org.name}</p>
      <h1 className="display-title mt-2">Submit an event</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-60">
        Add the essentials: title, venue, timings, description and ticket types. The platform team reviews the listing
        before it goes live.
      </p>
      <div className="mt-8">
        <EventForm
          mode="organizer"
          categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
          venues={venues.map((v) => ({ id: v.id, name: v.name, cityName: v.cityName }))}
          imageOptions={LOCAL_IMAGES}
        />
      </div>
    </div>
  );
}

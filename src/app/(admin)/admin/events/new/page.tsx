import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePageUser } from "@/lib/auth/session";
import { EventForm } from "@/components/portal/EventForm";
import { LOCAL_IMAGES } from "@/lib/local-images";

export const metadata: Metadata = { title: "New event" };


export default async function AdminNewEventPage() {
  const user = await requirePageUser("/admin/events/new");
  if (!hasPermission(user, "events.create")) redirect("/account?denied=1");

  const [categories, venues] = await Promise.all([
    prisma.eventCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.venue.findMany({ orderBy: { cityName: "asc" } }),
  ]);

  return (
    <div>
      <p className="eyebrow text-signal">Event management</p>
      <h1 className="display-title mt-2">Create an event</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-60">
        New events are created as demo-confidence listings. Add real ticket prices only when you have them from an
        authorized source.
      </p>
      <div className="mt-8">
        <EventForm
          mode="admin"
          categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
          venues={venues.map((v) => ({ id: v.id, name: v.name, cityName: v.cityName }))}
          imageOptions={LOCAL_IMAGES}
        />
      </div>
    </div>
  );
}

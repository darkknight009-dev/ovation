import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { formatDateTimeIST, formatINR } from "@/lib/format";
import { priceRange } from "@/lib/events";
import { hasPermission, requirePageUser } from "@/lib/auth/session";
import { EventStatusBadge } from "@/components/ui/badges";
import { DeleteEventButton, ModerationButtons } from "@/components/portal/ModerationButtons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage events" };

export default async function AdminEventsPage() {
  const user = await requirePageUser("/admin/events");
  const canPublish = hasPermission(user, "events.publish");
  const canDelete = hasPermission(user, "events.delete");
  const canCreate = hasPermission(user, "events.create");

  const events = await prisma.event.findMany({
    include: { venue: true, category: true, ticketTypes: true, organizer: { select: { name: true } } },
    orderBy: [{ status: "asc" }, { startsAt: "asc" }],
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-signal">Event management</p>
          <h1 className="display-title mt-2">All events</h1>
          <p className="mt-2 text-sm text-ink-60">{events.length} listings · demo and organizer submissions together</p>
        </div>
        {canCreate ? (
          <Link href="/admin/events/new" className="btn btn-primary btn-md">
            + New event
          </Link>
        ) : null}
      </div>

      <div className="mt-8 overflow-x-auto border border-ink/15">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-ink/15 bg-paper-deep text-left">
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-eyebrow text-ink-60">Event</th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-eyebrow text-ink-60">When</th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-eyebrow text-ink-60">Tickets from</th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-eyebrow text-ink-60">Status</th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-eyebrow text-ink-60">Actions</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-b border-ink/15 align-top last:border-b-0">
                <td className="px-4 py-3">
                  <p className="font-semibold">
                    {e.status === "PUBLISHED" ? (
                      <Link href={`/events/${e.slug}`} className="link-editorial">
                        {e.title}
                      </Link>
                    ) : (
                      e.title
                    )}
                    {e.isFeatured ? <span className="badge badge-signal ml-2">Featured</span> : null}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-60">
                    {e.category.name} · {e.venue.name}, {e.venue.cityName}
                    {e.organizer ? ` · ${e.organizer.name}` : ""}
                  </p>
                </td>
                <td className="tnum whitespace-nowrap px-4 py-3 text-xs">{formatDateTimeIST(e.startsAt.toISOString())}</td>
                <td className="tnum whitespace-nowrap px-4 py-3 text-xs">{formatINR(priceRange(e.ticketTypes).minPaise)}</td>
                <td className="px-4 py-3">
                  <EventStatusBadge status={e.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <ModerationButtons eventId={e.id} status={e.status} canPublish={canPublish} />
                    <Link href={`/admin/events/${e.id}`} className="btn btn-outline btn-sm">
                      Edit
                    </Link>
                    {canDelete ? <DeleteEventButton eventId={e.id} title={e.title} /> : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

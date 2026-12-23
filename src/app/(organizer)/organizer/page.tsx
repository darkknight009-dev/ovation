import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, organizerOrg, requirePageUser } from "@/lib/auth/session";
import { formatDateTimeIST, formatINR } from "@/lib/format";
import { priceRange } from "@/lib/events";
import { EventStatusBadge } from "@/components/ui/badges";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Organizer portal" };

export default async function OrganizerPage() {
  const user = await requirePageUser("/organizer");
  const org = organizerOrg(user);
  if (!org) redirect("/account?denied=1");

  const events = await prisma.event.findMany({
    where: { organizerOrgId: org.id },
    include: { venue: true, category: true, ticketTypes: true },
    orderBy: { startsAt: "desc" },
  });
  const canCreate = hasPermission(user, "events.create");

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-signal">Organizer · {org.name}</p>
          <h1 className="display-title mt-2">Your events</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-60">
            You only see and edit events that belong to {org.name}. Submissions are reviewed by the platform before they
            appear in the public directory.
          </p>
        </div>
        {canCreate ? (
          <Link href="/organizer/events/new" className="btn btn-primary btn-md">
            + Submit an event
          </Link>
        ) : null}
      </div>

      {events.length === 0 ? (
        <div className="mt-8 border border-dashed border-ink/25 p-10 text-center">
          <h2 className="font-display text-2xl font-semibold">No events yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-60">
            Submit your first event with venue, timings and ticket types. It will appear here with its moderation status.
          </p>
          {canCreate ? (
            <Link href="/organizer/events/new" className="btn btn-ink btn-md mt-5">
              Submit an event
            </Link>
          ) : null}
        </div>
      ) : (
        <ul className="mt-8 border border-ink/15">
          {events.map((e) => (
            <li key={e.id} className="flex flex-col gap-4 border-b border-ink/15 p-5 last:border-b-0 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <EventStatusBadge status={e.status} />
                  <span className="eyebrow text-signal">{e.category.name}</span>
                </div>
                <h2 className="mt-1.5 font-display text-xl font-semibold">
                  {e.status === "PUBLISHED" ? (
                    <Link href={`/events/${e.slug}`} className="link-editorial">
                      {e.title}
                    </Link>
                  ) : (
                    e.title
                  )}
                </h2>
                <p className="mt-1 text-sm text-ink-60">
                  {e.venue.name}, {e.venue.cityName} · {formatDateTimeIST(e.startsAt.toISOString())} · tickets from{" "}
                  {formatINR(priceRange(e.ticketTypes).minPaise)}
                </p>
                {e.status === "REJECTED" ? (
                  <p className="mt-1 text-xs text-err">This submission was rejected. Edit it and save to resubmit for review.</p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link href={`/organizer/events/${e.id}`} className="btn btn-outline btn-sm">
                  Edit
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

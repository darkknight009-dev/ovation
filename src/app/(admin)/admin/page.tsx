import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { formatDateTimeIST } from "@/lib/format";
import { EventStatusBadge } from "@/components/ui/badges";
import { ModerationButtons } from "@/components/portal/ModerationButtons";
import { hasPermission, requirePageUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminOverviewPage() {
  const user = await requirePageUser("/admin");
  const canPublish = hasPermission(user, "events.publish");

  const [statusGroups, userCount, savedTrips, generated, clickCount, pending, recentAudit, recentClicks] = await Promise.all([
    prisma.event.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.user.count(),
    prisma.tripPlan.count(),
    prisma.analyticsEvent.count({ where: { name: "trip_generated" } }),
    prisma.providerClick.count(),
    prisma.event.findMany({
      where: { status: "SUBMITTED" },
      include: { venue: true, category: true, organizer: true },
      orderBy: { updatedAt: "asc" },
      take: 10,
    }),
    prisma.auditLog.findMany({ include: { actor: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.providerClick.findMany({ include: { provider: true }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  const byStatus = Object.fromEntries(statusGroups.map((g) => [g.status, g._count._all]));
  const totalEvents = statusGroups.reduce((s, g) => s + g._count._all, 0);

  const stats = [
    { label: "Events", value: totalEvents, hint: `${byStatus.PUBLISHED ?? 0} published · ${byStatus.SUBMITTED ?? 0} waiting` },
    { label: "Pending moderation", value: byStatus.SUBMITTED ?? 0, hint: "Organizer submissions" },
    { label: "Users", value: userCount, hint: "Seeded + registered accounts" },
    { label: "Trip plans generated", value: generated, hint: "All-time generation events" },
    { label: "Saved trips", value: savedTrips, hint: "Itineraries saved by users" },
    { label: "Outbound clicks", value: clickCount, hint: "Referral clicks to providers" },
  ];

  return (
    <div className="space-y-10">
      <div>
        <p className="eyebrow text-signal">Operations</p>
        <h1 className="display-title mt-2">Platform overview</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-60">
          Moderate organizer submissions, watch the discovery-to-referral funnel and keep the content accurate.
        </p>
      </div>

      <section aria-label="Key numbers" className="grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-paper p-5">
            <p className="eyebrow text-ink-60">{s.label}</p>
            <p className="tnum mt-2 font-display text-4xl font-semibold leading-none">{s.value}</p>
            <p className="mt-2 text-xs text-ink-60">{s.hint}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="eyebrow text-signal">Moderation queue</h2>
          <Link href="/admin/events" className="btn btn-outline btn-sm">
            All events
          </Link>
        </div>
        {pending.length === 0 ? (
          <p className="mt-3 border border-dashed border-ink/25 p-6 text-sm text-ink-60">
            Nothing is waiting for review. Organizer submissions will appear here.
          </p>
        ) : (
          <ul className="mt-3 border border-ink/15">
            {pending.map((e) => (
              <li key={e.id} className="flex flex-col gap-3 border-b border-ink/15 p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="eyebrow text-signal">{e.category.name}</span>
                    <span className="text-xs text-ink-60">{e.venue.name}, {e.venue.cityName}</span>
                    <EventStatusBadge status={e.status} />
                  </div>
                  <p className="mt-1 truncate font-display text-lg font-semibold">{e.title}</p>
                  <p className="mt-0.5 text-xs text-ink-60">
                    {formatDateTimeIST(e.startsAt.toISOString())} · submitted by {e.organizer?.name ?? "platform"} ·{" "}
                    <Link href={`/admin/events/${e.id}`} className="link-editorial">
                      Review / edit
                    </Link>
                  </p>
                </div>
                <ModerationButtons eventId={e.id} status={e.status} canPublish={canPublish} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="eyebrow text-signal">Recent audit log</h2>
          <ul className="mt-3 border border-ink/15 text-sm">
            {recentAudit.length === 0 ? (
              <li className="p-4 text-ink-60">No audit entries yet.</li>
            ) : (
              recentAudit.map((a) => (
                <li key={a.id} className="border-b border-ink/15 px-4 py-2.5 last:border-b-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium">{a.action}</span>
                    <span className="text-xs text-ink-40">{formatDateTimeIST(a.createdAt.toISOString(), { year: false })}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-60">
                    {a.actor?.name ?? "system"} · {a.entityType}
                    {a.detail ? ` · ${a.detail}` : ""}
                  </p>
                </li>
              ))
            )}
          </ul>
        </section>

        <section>
          <h2 className="eyebrow text-signal">Recent outbound clicks</h2>
          <ul className="mt-3 border border-ink/15 text-sm">
            {recentClicks.length === 0 ? (
              <li className="p-4 text-ink-60">No referral clicks yet. Open a plan and press a booking link.</li>
            ) : (
              recentClicks.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 border-b border-ink/15 px-4 py-2.5 last:border-b-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.provider.name}</p>
                    <p className="truncate text-xs text-ink-60">{c.offerRef}</p>
                  </div>
                  <span className="shrink-0 text-xs text-ink-40">{formatDateTimeIST(c.createdAt.toISOString(), { year: false })}</span>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}

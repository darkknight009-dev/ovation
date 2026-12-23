import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePageUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Analytics" };

function pct(part: number, whole: number): string {
  if (whole <= 0) return "—";
  return `${Math.round((part / whole) * 1000) / 10}%`;
}

function Bar({ value, max }: { value: number; max: number }) {
  const width = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2 w-full bg-ink-08" aria-hidden="true">
      <div className="h-2 bg-signal" style={{ width: `${width}%` }} />
    </div>
  );
}

export default async function AdminAnalyticsPage() {
  const user = await requirePageUser("/admin/analytics");
  if (!hasPermission(user, "analytics.read")) redirect("/account?denied=1");

  const [nameCounts, viewRows, clickRows, tripRows] = await Promise.all([
    prisma.analyticsEvent.groupBy({ by: ["name"], _count: { _all: true } }),
    prisma.analyticsEvent.findMany({ where: { name: "event_view" }, select: { props: true }, take: 2000 }),
    prisma.providerClick.findMany({ include: { provider: { select: { name: true } } }, take: 2000 }),
    prisma.tripPlan.findMany({ select: { eventId: true, label: true } }),
  ]);

  const counts = Object.fromEntries(nameCounts.map((c) => [c.name, c._count._all]));
  const views = counts.event_view ?? 0;
  const generated = counts.trip_generated ?? 0;
  const saved = counts.trip_saved ?? 0;
  const outbound = counts.outbound_click ?? 0;

  // Event views by slug
  const viewsBySlug = new Map<string, number>();
  for (const row of viewRows) {
    try {
      const p = JSON.parse(row.props ?? "{}") as { slug?: string };
      if (p.slug) viewsBySlug.set(p.slug, (viewsBySlug.get(p.slug) ?? 0) + 1);
    } catch {
      // ignore malformed props
    }
  }
  const sortedViews = [...viewsBySlug.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxViews = sortedViews[0]?.[1] ?? 0;

  // Outbound clicks by provider + category
  const clicksByProvider = new Map<string, number>();
  for (const c of clickRows) {
    const key = `${c.provider.name} · ${c.category.replace("_", " ")}`;
    clicksByProvider.set(key, (clicksByProvider.get(key) ?? 0) + 1);
  }
  const sortedClicks = [...clicksByProvider.entries()].sort((a, b) => b[1] - a[1]);
  const maxClicks = sortedClicks[0]?.[1] ?? 0;

  // Saved trips by plan type
  const savedByType = new Map<string, number>();
  for (const t of tripRows) savedByType.set(t.label, (savedByType.get(t.label) ?? 0) + 1);

  const funnel = [
    { label: "Event detail views", value: views, hint: "People who opened an event page" },
    { label: "Trip plans generated", value: generated, hint: `${pct(generated, views)} of event views` },
    { label: "Trips saved", value: saved, hint: `${pct(saved, generated)} of generated plans` },
    { label: "Outbound booking clicks", value: outbound, hint: `${pct(outbound, generated)} of generated plans` },
  ];
  const maxFunnel = Math.max(...funnel.map((f) => f.value), 1);

  return (
    <div className="space-y-10">
      <div>
        <p className="eyebrow text-signal">Analytics</p>
        <h1 className="display-title mt-2">Discovery → plan → referral</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-60">
          The core funnel for the MVP. Data comes from first-party events stored in the database — no third-party
          trackers are active in this build.
        </p>
      </div>

      <section aria-label="Funnel" className="grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-4">
        {funnel.map((f) => (
          <div key={f.label} className="bg-paper p-5">
            <p className="eyebrow text-ink-60">{f.label}</p>
            <p className="tnum mt-2 font-display text-4xl font-semibold leading-none">{f.value}</p>
            <p className="mt-1.5 text-xs text-ink-60">{f.hint}</p>
            <div className="mt-3">
              <Bar value={f.value} max={maxFunnel} />
            </div>
          </div>
        ))}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="eyebrow text-signal">Most viewed events</h2>
          {sortedViews.length === 0 ? (
            <p className="mt-3 border border-dashed border-ink/25 p-5 text-sm text-ink-60">No event views recorded yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {sortedViews.map(([slug, n]) => (
                <li key={slug}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{slug}</span>
                    <span className="tnum shrink-0">{n}</span>
                  </div>
                  <div className="mt-1.5">
                    <Bar value={n} max={maxViews} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="eyebrow text-signal">Outbound clicks by provider</h2>
          {sortedClicks.length === 0 ? (
            <p className="mt-3 border border-dashed border-ink/25 p-5 text-sm text-ink-60">
              No referral clicks yet. Open a plan and press a booking link to record one.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {sortedClicks.map(([key, n]) => (
                <li key={key}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{key}</span>
                    <span className="tnum shrink-0">{n}</span>
                  </div>
                  <div className="mt-1.5">
                    <Bar value={n} max={maxClicks} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <h2 className="eyebrow text-signal">Saved trips by plan type</h2>
        {savedByType.size === 0 ? (
          <p className="mt-3 border border-dashed border-ink/25 p-5 text-sm text-ink-60">No saved trips yet.</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-3">
            {[...savedByType.entries()].map(([label, n]) => (
              <div key={label} className="border border-ink/15 px-4 py-3">
                <p className="eyebrow text-ink-60">{label}</p>
                <p className="tnum mt-1 font-display text-2xl font-semibold">{n}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

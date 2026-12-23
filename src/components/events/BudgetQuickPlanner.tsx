"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { IconArrowRight } from "@/components/ui/Icons";

export interface QuickEvent {
  slug: string;
  title: string;
  cityName: string;
  dateLabel: string;
  fromPaise: number;
}

export interface QuickCity {
  slug: string;
  name: string;
}

/** Homepage budget widget: picks an event + origin and hands off to the full planner. */
export function BudgetQuickPlanner({
  events,
  cities,
  defaultOrigin,
}: {
  events: QuickEvent[];
  cities: QuickCity[];
  defaultOrigin: string;
}) {
  const [slug, setSlug] = useState(events[0]?.slug ?? "");
  const [origin, setOrigin] = useState(
    cities.some((c) => c.slug === defaultOrigin) ? defaultOrigin : (cities[0]?.slug ?? ""),
  );
  const [travelers, setTravelers] = useState(2);
  const [budget, setBudget] = useState("20000");

  const href = useMemo(() => {
    const params = new URLSearchParams();
    params.set("from", origin);
    params.set("t", String(travelers));
    if (budget.trim()) params.set("budget", budget.trim());
    return `/plan/${slug}?${params.toString()}`;
  }, [slug, origin, travelers, budget]);

  const selected = events.find((e) => e.slug === slug);

  return (
    <div className="border border-paper/20 bg-ink p-6 text-paper sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="quick-event" className="label text-paper/60">
            Which event?
          </label>
          <select id="quick-event" className="select select-paper" value={slug} onChange={(e) => setSlug(e.target.value)}>
            {events.map((e) => (
              <option key={e.slug} value={e.slug} className="text-ink">
                {e.title} — {e.cityName} · {e.dateLabel}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="quick-origin" className="label text-paper/60">
            Starting from
          </label>
          <select id="quick-origin" className="select select-paper" value={origin} onChange={(e) => setOrigin(e.target.value)}>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug} className="text-ink">
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className="label text-paper/60">Travellers</span>
          <div className="flex h-11 items-center justify-between border border-paper/30 px-1">
            <button
              type="button"
              onClick={() => setTravelers((n) => Math.max(1, n - 1))}
              className="h-9 w-9 text-lg leading-none transition-colors hover:text-signal"
              aria-label="Fewer travellers"
            >
              −
            </button>
            <span className="tnum text-sm font-semibold">
              {travelers} {travelers === 1 ? "traveller" : "travellers"}
            </span>
            <button
              type="button"
              onClick={() => setTravelers((n) => Math.min(12, n + 1))}
              className="h-9 w-9 text-lg leading-none transition-colors hover:text-signal"
              aria-label="More travellers"
            >
              +
            </button>
          </div>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="quick-budget" className="label text-paper/60">
            Budget per person (₹) — optional
          </label>
          <input
            id="quick-budget"
            inputMode="numeric"
            className="input-paper tnum"
            value={budget}
            onChange={(e) => setBudget(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="e.g. 20000"
            maxLength={7}
          />
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-paper/55">
          {selected
            ? `Tickets from ₹${Math.round(selected.fromPaise / 100).toLocaleString("en-IN")} · next step sets travel, stay and food.`
            : "Pick an event to start."}
        </p>
        <Link href={href} className="btn btn-primary btn-lg shrink-0">
          Calculate the real cost <IconArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

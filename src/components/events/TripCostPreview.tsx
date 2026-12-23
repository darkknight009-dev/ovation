"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { EngineError, generateTripPlans, suggestTripDates } from "@/lib/engine/plan";
import type { EventContext } from "@/lib/engine/types";
import { formatINR } from "@/lib/format";
import { IconArrowRight } from "@/components/ui/Icons";
import { ConfidenceBadge } from "@/components/ui/badges";

/** Instant complete-trip estimate on the event detail page (same pure engine as the planner). */
export function TripCostPreview({
  event,
  cities,
  defaultOrigin,
  slug,
}: {
  event: EventContext;
  cities: Array<{ slug: string; name: string }>;
  defaultOrigin: string;
  slug: string;
}) {
  const [origin, setOrigin] = useState(
    cities.some((c) => c.slug === defaultOrigin) ? defaultOrigin : (cities[0]?.slug ?? "chandigarh"),
  );
  const [travelers, setTravelers] = useState(2);

  const { res, error } = useMemo(() => {
    try {
      const dates = suggestTripDates(event, origin);
      const result = generateTripPlans(event, {
        eventId: event.id,
        originCity: origin,
        travelers,
        departDate: dates.departDate,
        returnDate: dates.returnDate,
        budgetPerPersonPaise: null,
        maxTravelHours: null,
        transportPref: "any",
        hotelPref: "budget",
        foodPref: "mixed",
      });
      return { res: result, error: null as string | null };
    } catch (e) {
      return { res: null, error: e instanceof EngineError ? e.message : "Could not estimate this trip." };
    }
  }, [event, origin, travelers]);

  const plannerHref = `/plan/${slug}?from=${origin}&t=${travelers}`;

  return (
    <div className="border border-ink/20 bg-paper-deep p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-signal">Complete trip estimate</p>
          <p className="mt-1 text-sm text-ink-60">Ticket + travel + stay + food + local transport</p>
        </div>
        {res ? <ConfidenceBadge confidence={res.plans[0]?.costConfidence ?? "estimated"} /> : null}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="preview-origin" className="label">
            Starting from
          </label>
          <select
            id="preview-origin"
            className="select h-10 text-[13px]"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
          >
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className="label">Travellers</span>
          <div className="flex h-10 items-center justify-between border border-ink/25 bg-paper px-1">
            <button
              type="button"
              onClick={() => setTravelers((n) => Math.max(1, n - 1))}
              className="h-8 w-8 text-lg leading-none hover:text-signal"
              aria-label="Fewer travellers"
            >
              −
            </button>
            <span className="tnum text-sm font-semibold">{travelers}</span>
            <button
              type="button"
              onClick={() => setTravelers((n) => Math.min(12, n + 1))}
              className="h-8 w-8 text-lg leading-none hover:text-signal"
              aria-label="More travellers"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {error ? (
        <p className="mt-4 text-sm text-err" role="status">
          {error}
        </p>
      ) : res ? (
        <div className="mt-4 border-t border-ink/15">
          {res.plans.map((p) => (
            <div key={p.planType} className="flex items-center justify-between gap-3 border-b border-ink/15 py-2.5">
              <div>
                <p className="text-sm font-semibold">
                  {p.label}
                  {p.recommended ? <span className="badge badge-signal ml-2">Recommended</span> : null}
                </p>
                <p className="text-xs text-ink-60">
                  {p.transport.serviceName} · {p.hotel ? `${p.hotel.name}` : "day trip"}
                </p>
              </div>
              <div className="text-right">
                <p className="tnum text-sm font-semibold">{formatINR(p.perPersonPaise)}</p>
                <p className="text-[11px] text-ink-60">per person</p>
              </div>
            </div>
          ))}
          <p className="mt-3 text-xs text-ink-60">
            Estimated for {travelers} traveller{travelers === 1 ? "" : "s"}. Budget hotel, mixed dining, any transport,
            including a 5% buffer. Not a live quote.
          </p>
        </div>
      ) : null}

      <Link href={plannerHref} className="btn btn-primary btn-lg mt-5 w-full">
        Build my full trip <IconArrowRight className="h-4 w-4" />
      </Link>
      <p className="mt-3 text-center text-xs text-ink-60">Free to plan. No account needed to try.</p>
    </div>
  );
}

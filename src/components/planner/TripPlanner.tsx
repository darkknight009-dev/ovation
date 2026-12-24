"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { buildCustomPlan, EngineError, suggestTripDates } from "@/lib/engine/plan";
import { DEVELOPMENT_PROVIDERS, getCity, haversineKm, HOTEL_TIER_LABELS } from "@/lib/engine/catalog";
import { addDays } from "@/lib/engine/time";
import {
  PLAN_TYPES,
  type EventContext,
  type FoodPref,
  type GeneratedPlan,
  type HotelPref,
  type PlanSelection,
  type PlanType,
  type TransportPref,
  type TripInput,
  type TripResult,
} from "@/lib/engine/types";
import { formatDateTimeIST, formatDuration, formatINR, formatINR as inr, rupeesToPaise } from "@/lib/format";
import { trackClient } from "@/lib/client-analytics";
import { AnimatedPrice } from "@/components/ui/AnimatedPrice";
import { ConfidenceBadge, SourceBadge } from "@/components/ui/badges";
import {
  IconAlert,
  IconArrowRight,
  IconBed,
  IconBus,
  IconCar,
  IconCheck,
  IconClock,
  IconExternal,
  IconPlane,
  IconPlus,
  IconTicket,
  IconTrain,
  IconUtensils,
} from "@/components/ui/Icons";

const PROVIDER_NAMES: Record<string, string> = Object.fromEntries(
  DEVELOPMENT_PROVIDERS.map((p) => [p.slug, p.name]),
);

function modeIcon(mode: string, className = "h-4 w-4") {
  if (mode === "train") return <IconTrain className={className} />;
  if (mode === "bus") return <IconBus className={className} />;
  if (mode === "flight") return <IconPlane className={className} />;
  return <IconCar className={className} />;
}

function categoryIcon(category: string) {
  if (category === "ticket") return <IconTicket className="h-4 w-4" />;
  if (category === "transport") return <IconTrain className="h-4 w-4" />;
  if (category === "hotel") return <IconBed className="h-4 w-4" />;
  if (category === "food") return <IconUtensils className="h-4 w-4" />;
  if (category === "local_transport") return <IconCar className="h-4 w-4" />;
  return <IconClock className="h-4 w-4" />;
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div>
      <span className="label">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(o.value)}
            aria-pressed={value === o.value}
            className={`h-9 rounded-[2px] border px-3 text-[13px] font-medium transition-colors disabled:opacity-50 ${
              value === o.value ? "border-ink bg-ink text-paper" : "border-ink/25 text-ink-80 hover:border-ink"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export interface TripPlannerProps {
  event: EventContext;
  eventSlug: string;
  cities: Array<{ slug: string; name: string }>;
  defaultOrigin: string;
  defaultTravelers: number;
  defaultBudgetRupees: string;
  isAuthenticated: boolean;
}

export function TripPlanner({
  event,
  eventSlug,
  cities,
  defaultOrigin,
  defaultTravelers,
  defaultBudgetRupees,
  isAuthenticated,
}: TripPlannerProps) {
  const initialOrigin = cities.some((c) => c.slug === defaultOrigin) ? defaultOrigin : (cities[0]?.slug ?? "chandigarh");
  const initialDates = suggestTripDates(event, initialOrigin);
  const reduce = useReducedMotion();

  const [origin, setOrigin] = useState(initialOrigin);
  const [travelers, setTravelers] = useState(Math.min(12, Math.max(1, defaultTravelers)));
  const [departDate, setDepartDate] = useState(initialDates.departDate);
  const [returnDate, setReturnDate] = useState(initialDates.returnDate);
  const [budgetRupees, setBudgetRupees] = useState(defaultBudgetRupees);
  const [transportPref, setTransportPref] = useState<TransportPref>("any");
  const [hotelPref, setHotelPref] = useState<HotelPref>("budget");
  const [foodPref, setFoodPref] = useState<FoodPref>("mixed");
  const [maxHours, setMaxHours] = useState("");

  const [result, setResult] = useState<TripResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<PlanType>("balanced");
  const [edits, setEdits] = useState<Partial<Record<PlanType, GeneratedPlan>>>({});
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [savedTripId, setSavedTripId] = useState<string | null>(null);

  const budgetPaise = useMemo(() => {
    const p = rupeesToPaise(budgetRupees);
    return p !== null && p >= 1000 ? p : null;
  }, [budgetRupees]);
  const maxHoursNum = useMemo(() => {
    const n = Number(maxHours);
    return maxHours && Number.isFinite(n) && n > 0 ? n : null;
  }, [maxHours]);

  const currentInput: TripInput = useMemo(
    () => ({
      eventId: event.id,
      originCity: origin,
      travelers,
      departDate,
      returnDate,
      budgetPerPersonPaise: budgetPaise,
      maxTravelHours: maxHoursNum,
      transportPref,
      hotelPref,
      foodPref,
    }),
    [event.id, origin, travelers, departDate, returnDate, budgetPaise, maxHoursNum, transportPref, hotelPref, foodPref],
  );

  const isStale = !!result && JSON.stringify(result.input) !== JSON.stringify(currentInput);

  const basePlan = result?.plans.find((p) => p.planType === selectedType) ?? null;
  const activePlan: GeneratedPlan | null = basePlan ? (edits[selectedType] ?? basePlan) : null;

  function changeOrigin(next: string) {
    setOrigin(next);
    const d = suggestTripDates(event, next);
    setDepartDate(d.departDate);
    setReturnDate(d.returnDate);
  }

  async function generate(overrides?: Partial<TripInput>) {
    const input: TripInput = { ...currentInput, ...overrides };
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/trips/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not generate plans. Check the inputs and try again.");
        return;
      }
      const trip = data as TripResult;
      setResult(trip);
      setEdits({});
      setSaveState("idle");
      setSavedTripId(null);
      setSelectedType(trip.recommendation ?? trip.plans[0]?.planType ?? "balanced");
      trackClient("planner_open", { event: eventSlug, origin: input.originCity });
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void generate();
  }

  function applySelection(patch: Partial<PlanSelection>) {
    if (!result || !activePlan || !basePlan) return;
    const selection: PlanSelection = { ...activePlan.selection, ...patch, planType: activePlan.selection.planType };
    try {
      const custom = buildCustomPlan(event, result.input, selection);
      setEdits((prev) => ({ ...prev, [selectedType]: custom }));
      setError(null);
      setSaveState("idle");
      setSavedTripId(null);
    } catch (err) {
      setError(err instanceof EngineError ? err.message : "Could not update the plan. Try another option.");
    }
  }

  function addNight() {
    const next = addDays(returnDate, 1);
    setReturnDate(next);
    void generate({ returnDate: next });
  }

  async function saveTrip() {
    if (!result || !activePlan) return;
    if (!isAuthenticated) {
      window.location.href = `/login?next=${encodeURIComponent(`/plan/${eventSlug}`)}`;
      return;
    }
    setSaveState("saving");
    setError(null);
    try {
      const res = await fetch("/api/v1/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id, input: result.input, selection: activePlan.selection }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveState("error");
        setError(data.error ?? "Could not save the trip.");
        return;
      }
      setSavedTripId(data.id);
      setSaveState("saved");
    } catch {
      setSaveState("error");
      setError("Network error while saving. Try again.");
    }
  }

  const allowedHotels = result?.alternatives.hotels ?? [];
  const nightOptions = [0, 6, 8, 12, 18, 24];

  return (
    <div className="grid gap-10 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[390px_minmax(0,1fr)]">
      {/* ---------------- Input form ---------------- */}
      <aside>
        <form onSubmit={onSubmit} className="border border-ink/15 p-5 lg:sticky lg:top-28" aria-label="Trip brief">
          <div className="flex items-center justify-between">
            <h2 className="eyebrow text-signal">Your trip brief</h2>
            <span className="badge badge-ink">Step 1 · Inputs</span>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="p-origin" className="label">
                Starting city
              </label>
              <select id="p-origin" className="select" value={origin} onChange={(e) => changeOrigin(e.target.value)}>
                {cities.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="label">Travellers</span>
              <div className="flex h-11 items-center justify-between border border-ink/25 px-1">
                <button
                  type="button"
                  onClick={() => setTravelers((n) => Math.max(1, n - 1))}
                  className="h-9 w-9 text-lg leading-none hover:text-signal"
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
                  className="h-9 w-9 text-lg leading-none hover:text-signal"
                  aria-label="More travellers"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="p-depart" className="label">
                  Depart on
                </label>
                <input
                  id="p-depart"
                  type="date"
                  className="input tnum px-2.5 text-[13px]"
                  value={departDate}
                  onChange={(e) => setDepartDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="p-return" className="label">
                  Return on
                </label>
                <input
                  id="p-return"
                  type="date"
                  className="input tnum px-2.5 text-[13px]"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="p-budget" className="label">
                Budget per person (₹) — optional
              </label>
              <input
                id="p-budget"
                inputMode="numeric"
                className="input tnum"
                placeholder="e.g. 20000"
                value={budgetRupees}
                onChange={(e) => setBudgetRupees(e.target.value.replace(/[^0-9]/g, ""))}
                maxLength={7}
              />
              <p className="field-hint">Plans over this budget are shown but never recommended.</p>
            </div>

            <Segmented<TransportPref>
              label="Travel preference"
              value={transportPref}
              onChange={setTransportPref}
              options={[
                { value: "any", label: "Any" },
                { value: "train", label: "Train" },
                { value: "bus", label: "Bus" },
                { value: "flight", label: "Flight" },
              ]}
            />

            <div>
              <label htmlFor="p-maxhours" className="label">
                Maximum travel time each way
              </label>
              <select id="p-maxhours" className="select" value={maxHours} onChange={(e) => setMaxHours(e.target.value)}>
                <option value="">No limit</option>
                {nightOptions.filter((h) => h > 0).map((h) => (
                  <option key={h} value={String(h)}>
                    Up to {h} hours
                  </option>
                ))}
              </select>
            </div>

            <Segmented<HotelPref>
              label="Stay preference"
              value={hotelPref}
              onChange={setHotelPref}
              options={[
                { value: "hostel", label: "Hostel" },
                { value: "budget", label: "Budget hotel" },
                { value: "premium", label: "Premium" },
              ]}
            />

            <Segmented<FoodPref>
              label="Food preference"
              value={foodPref}
              onChange={setFoodPref}
              options={[
                { value: "affordable", label: "Affordable" },
                { value: "mixed", label: "Mixed" },
                { value: "premium", label: "Premium" },
              ]}
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-lg mt-6 w-full">
            {loading ? "Building plans…" : result ? (isStale ? "Update plans" : "Regenerate plans") : "Generate trip plans"}
          </button>
          {result && isStale ? (
            <p className="mt-2 text-xs font-medium text-warn">You changed the inputs. Generate again to refresh the plans.</p>
          ) : null}
          <p className="mt-3 text-xs text-ink-60">
            Plans use estimated development prices. Every line item shows its source — nothing is shown as live unless
            it truly is.
          </p>
        </form>
      </aside>

      {/* ---------------- Results ---------------- */}
      <div className="min-w-0">
        {error ? (
          <div role="alert" className="mb-6 flex items-start gap-3 border border-err/40 bg-err/5 px-4 py-3 text-sm text-err">
            <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {!result && !loading ? (
          <div className="flex h-full min-h-[420px] flex-col items-start justify-center border border-dashed border-ink/25 p-8">
            <p className="num-tag">Step 2 · Get your plans</p>
            <h2 className="display-title mt-3 max-w-lg">
              Three complete plans: <span className="serif-accent">lowest cost, balanced, comfortable.</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-60">
              Fill in the brief on the left and generate. You will see the ticket, return travel, a stay near{" "}
              {event.venueName}, food, local transport and a small buffer — each as a separate line.
            </p>
            <ul className="mt-6 space-y-2 text-sm text-ink-80">
              <li className="flex items-center gap-2">
                <IconCheck className="h-4 w-4 text-signal" /> Swap travel, stay or ticket class and the total updates
              </li>
              <li className="flex items-center gap-2">
                <IconCheck className="h-4 w-4 text-signal" /> Plans that break your budget are flagged, never recommended
              </li>
              <li className="flex items-center gap-2">
                <IconCheck className="h-4 w-4 text-signal" /> Save the itinerary and open it offline later
              </li>
            </ul>
          </div>
        ) : null}

        {loading && !result ? (
          <div className="space-y-4" role="status" aria-label="Building plans">
            <div className="grid gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 animate-pulse border border-ink/15 bg-ink-08" />
              ))}
            </div>
            <div className="h-72 animate-pulse border border-ink/15 bg-ink-08" />
            <span className="sr-only">Building your plans…</span>
          </div>
        ) : null}

        {result && activePlan ? (
          <div className="space-y-8">
            {loading ? (
              <div role="status" aria-label="Updating plans" className="h-0.5 w-full animate-pulse bg-signal">
                <span className="sr-only">Updating plans…</span>
              </div>
            ) : null}

            {/* Plan tabs */}
            <section aria-label="Plans">
              <div className="flex items-center justify-between gap-3">
                <h2 className="eyebrow text-signal">Step 2 · Compare plans</h2>
                {loading ? <span className="text-xs text-ink-60">Updating…</span> : null}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3" role="tablist" aria-label="Trip plans">
                {PLAN_TYPES.map((type) => {
                  const plan = result.plans.find((p) => p.planType === type);
                  if (!plan) return null;
                  const edited = edits[type];
                  const shownTotal = edited?.totalPaise ?? plan.totalPaise;
                  const shownPp = edited?.perPersonPaise ?? plan.perPersonPaise;
                  const isActive = selectedType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setSelectedType(type);
                        setSaveState("idle");
                        setSavedTripId(null);
                      }}
                      className={`rounded-[2px] border p-4 text-left transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-0.5 ${
                        isActive ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-lg font-semibold">{plan.label}</span>
                        {plan.recommended ? (
                          <span className={`badge ${isActive ? "border-signal bg-signal text-paper" : "badge-signal"}`}>
                            Recommended
                          </span>
                        ) : null}
                      </div>
                      <div className="tnum mt-2 font-display text-2xl font-semibold">{inr(shownTotal)}</div>
                      <div className={`tnum text-xs ${isActive ? "text-paper/65" : "text-ink-60"}`}>
                        {inr(shownPp)} per person
                      </div>
                      <div className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${isActive ? "text-paper/70" : "text-ink-60"}`}>
                        <span className="inline-flex items-center gap-1">
                          {modeIcon(plan.transport.mode, "h-3.5 w-3.5")} {plan.transport.serviceName}
                        </span>
                        {plan.withinBudget === false ? (
                          <span className={isActive ? "text-signal" : "text-err"}>
                            Over budget by {inr(plan.overBudgetByPaise)}
                          </span>
                        ) : null}
                        {edited ? <span className="badge border-signal text-signal">Edited</span> : null}
                      </div>
                    </button>
                  );
                })}
              </div>

              {result.budgetMessage ? (
                <div role="status" className="mt-4 flex items-start gap-3 border border-warn/50 bg-warn/5 px-4 py-3 text-sm text-warn">
                  <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{result.budgetMessage}</span>
                </div>
              ) : null}

              {result.notes.length > 0 ? (
                <ul className="mt-4 space-y-1.5 text-sm text-ink-60">
                  {result.notes.map((n, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-signal">—</span> {n}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            {/* Active plan */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selectedType}
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <section className="border border-ink/20" aria-label={`${activePlan.label} details`}>
              <div className="border-b border-ink/15 p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="eyebrow text-signal">Step 3 · Your plan</span>
                  <span className="badge badge-solid">{activePlan.label}</span>
                  {activePlan.recommended ? <span className="badge badge-signal">Recommended</span> : null}
                  <ConfidenceBadge confidence={activePlan.costConfidence} />
                  {edits[selectedType] ? <span className="badge badge-warn">Edited by you</span> : null}
                </div>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="eyebrow text-ink-60">Total for {result.input.travelers} traveller{result.input.travelers === 1 ? "" : "s"}</p>
                    <AnimatedPrice paise={activePlan.totalPaise} className="mt-1 block font-display text-[42px] font-semibold leading-none tracking-tight sm:text-5xl" />
                    <p className="tnum mt-2 text-sm text-ink-60">
                      <AnimatedPrice paise={activePlan.perPersonPaise} className="font-semibold text-ink" /> per person
                      {result.input.budgetPerPersonPaise !== null ? (
                        activePlan.withinBudget ? (
                          <span className="ml-2 font-medium text-ok">
                            · {formatINR(result.input.budgetPerPersonPaise - activePlan.perPersonPaise)} under your budget
                          </span>
                        ) : (
                          <span className="ml-2 font-medium text-err">
                            · {formatINR(activePlan.overBudgetByPaise)} over your budget
                          </span>
                        )
                      ) : null}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void saveTrip()}
                      disabled={saveState === "saving"}
                      className="btn btn-ink btn-md"
                    >
                      {saveState === "saving"
                        ? "Saving…"
                        : saveState === "saved"
                          ? "Saved"
                          : isAuthenticated
                            ? "Save this trip"
                            : "Sign in to save"}
                    </button>
                    {savedTripId ? (
                      <Link href={`/trips/${savedTripId}`} className="btn btn-primary btn-md">
                        View itinerary <IconArrowRight className="h-4 w-4" />
                      </Link>
                    ) : null}
                  </div>
                </div>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-80">{activePlan.explanation}</p>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink-60">
                  {activePlan.highlights.map((h, i) => (
                    <li key={i} className="flex items-center gap-1.5">
                      <IconCheck className="h-3.5 w-3.5 shrink-0 text-signal" /> {h}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Breakdown */}
              <div className="p-5 sm:p-6">
                <h3 className="eyebrow text-ink-60">Cost breakdown</h3>
                <ul className="mt-3">
                  {activePlan.components.map((c, i) => (
                    <li key={`${c.category}-${i}`} className="grid grid-cols-[1fr_auto] items-start gap-3 border-t border-ink/15 py-3 sm:grid-cols-[1fr_auto_auto]">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border border-ink/15 text-ink-60">
                          {categoryIcon(c.category)}
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{c.label}</p>
                          <p className="mt-0.5 text-xs text-ink-60">{c.detail}</p>
                          {c.bookingUrl ? (
                            <a
                              href={c.bookingUrl}
                              rel="nofollow"
                              onClick={() => trackClient("outbound_intent", { category: c.category, provider: c.providerSlug ?? "" })}
                              className="link-editorial mt-1.5 inline-flex items-center gap-1 text-xs font-medium"
                            >
                              Booking link · {PROVIDER_NAMES[c.providerSlug ?? ""] ?? "Partner"}{" "}
                              <IconExternal className="h-3 w-3" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                      <div className="hidden sm:block">
                        <SourceBadge sourceType={c.sourceType} />
                      </div>
                      <div className="text-right">
                        <span className="tnum text-sm font-semibold">{formatINR(c.pricePaise)}</span>
                        <div className="mt-1 sm:hidden">
                          <SourceBadge sourceType={c.sourceType} />
                        </div>
                      </div>
                    </li>
                  ))}
                  <li className="flex items-center justify-between border-t-2 border-ink pt-3">
                    <span className="font-display text-lg font-semibold">Total</span>
                    <span className="tnum font-display text-xl font-semibold">{formatINR(activePlan.totalPaise)}</span>
                  </li>
                </ul>
              </div>

              {/* Itinerary legs */}
              <div className="border-t border-ink/15 p-5 sm:p-6">
                <h3 className="eyebrow text-ink-60">Your journey</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="border border-ink/15 p-4">
                    <p className="eyebrow flex items-center gap-2 text-signal">
                      {modeIcon(activePlan.transport.mode)} Outbound
                    </p>
                    <p className="mt-2 text-sm font-semibold">{activePlan.transport.serviceName}</p>
                    <p className="tnum mt-1 text-sm text-ink-80">
                      {formatDateTimeIST(activePlan.transport.outDepartAt, { weekday: true, year: false })}
                    </p>
                    <p className="tnum mt-0.5 text-sm text-ink-80">
                      → {formatDateTimeIST(activePlan.transport.outArriveAt, { weekday: true, year: false })}
                    </p>
                    <p className="mt-2 text-xs text-ink-60">
                      {formatDuration(activePlan.transport.travelHours)} · arrives{" "}
                      {formatDuration(Math.max(0, (Date.parse(event.startsAt) - Date.parse(activePlan.transport.outArriveAt)) / 60000) / 60)} before the event
                    </p>
                  </div>
                  <div className="border border-ink/15 p-4">
                    <p className="eyebrow flex items-center gap-2 text-signal">
                      {modeIcon(activePlan.transport.mode)} Return
                    </p>
                    <p className="mt-2 text-sm font-semibold">{activePlan.transport.serviceName}</p>
                    <p className="tnum mt-1 text-sm text-ink-80">
                      {formatDateTimeIST(activePlan.transport.retDepartAt, { weekday: true, year: false })}
                    </p>
                    <p className="tnum mt-0.5 text-sm text-ink-80">
                      → {formatDateTimeIST(activePlan.transport.retArriveAt, { weekday: true, year: false })}
                    </p>
                    <p className="mt-2 text-xs text-ink-60">Round-trip fare estimated from the same rate each way</p>
                  </div>
                  <div className="border border-ink/15 p-4">
                    <p className="eyebrow text-signal">Event</p>
                    <p className="mt-2 text-sm font-semibold">{event.title}</p>
                    <p className="tnum text-sm text-ink-80">
                      {formatDateTimeIST(event.startsAt, { weekday: true })} → {formatDateTimeIST(event.endsAt, { weekday: true })}
                    </p>
                    <p className="mt-1 text-xs text-ink-60">{event.venueName}</p>
                    <p className="mt-2 text-xs text-ink-60">
                      Ticket: {activePlan.ticket.name} × {activePlan.ticket.count} · <SourceBadge sourceType={activePlan.ticket.sourceType} />
                    </p>
                  </div>
                  <div className="border border-ink/15 p-4">
                    <p className="eyebrow text-signal">Stay</p>
                    {activePlan.hotel ? (
                      <>
                        <p className="mt-2 text-sm font-semibold">{activePlan.hotel.name}</p>
                        <p className="text-xs text-ink-60">
                          {activePlan.hotel.area} · {activePlan.hotel.rating.toFixed(1)}★ · {HOTEL_TIER_LABELS[activePlan.hotel.tier]}
                        </p>
                        <p className="tnum mt-1 text-sm text-ink-80">
                          {activePlan.hotel.nights} night{activePlan.hotel.nights === 1 ? "" : "s"} × {activePlan.hotel.rooms} room
                          {activePlan.hotel.rooms === 1 ? "" : "s"} · {activePlan.hotel.distanceKm} km from {event.venueName}
                        </p>
                      </>
                    ) : (
                      <p className="mt-2 text-sm text-ink-80">No stay needed — you return the same day.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Editor */}
              <div className="border-t border-ink/15 bg-paper-deep p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="eyebrow text-signal">Step 4 · Adjust this plan</h3>
                  <p className="text-xs text-ink-60">Totals recalculate instantly with the same rules.</p>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="swap-transport" className="label">
                      Travel option
                    </label>
                    <select
                      id="swap-transport"
                      className="select bg-paper"
                      value={activePlan.selection.transportId}
                      onChange={(e) => applySelection({ transportId: e.target.value })}
                    >
                      {result.alternatives.transport.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.serviceName} — {formatDuration(o.travelHours)} · {formatINR(o.perPersonRoundTripPaise)} return
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="swap-hotel" className="label">
                      Stay option ({HOTEL_TIER_LABELS[hotelPref]})
                    </label>
                    <select
                      id="swap-hotel"
                      className="select bg-paper"
                      value={activePlan.selection.hotelId ?? ""}
                      disabled={activePlan.hotelNights === 0}
                      onChange={(e) => applySelection({ hotelId: e.target.value })}
                    >
                      {allowedHotels.map((h) => {
                        const km = haversineKm(h.lat, h.lng, event.venueLat, event.venueLng).toFixed(1);
                        return (
                          <option key={h.id} value={h.id}>
                            {h.name}, {h.area} — {formatINR(h.pricePerNightPaise)}/night · {km} km · {h.rating.toFixed(1)}★
                          </option>
                        );
                      })}
                    </select>
                    {activePlan.hotelNights === 0 ? (
                      <p className="field-hint">Day trip — no stay included. Add a night to include a hotel.</p>
                    ) : null}
                  </div>
                  <div>
                    <label htmlFor="swap-ticket" className="label">
                      Ticket class
                    </label>
                    <select
                      id="swap-ticket"
                      className="select bg-paper"
                      value={activePlan.selection.ticketIndex}
                      onChange={(e) => applySelection({ ticketIndex: Number(e.target.value) })}
                    >
                      {[...event.ticketTypes]
                        .map((t, i) => ({ ...t, originalIndex: i }))
                        .sort((a, b) => a.pricePaise - b.pricePaise)
                        .map((t, sortedIndex) => (
                          <option key={`${t.name}-${t.originalIndex}`} value={sortedIndex}>
                            {t.name} — {formatINR(t.pricePaise)}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button type="button" onClick={addNight} className="btn btn-outline btn-md w-full" disabled={loading}>
                      <IconPlus className="h-4 w-4" /> Add one more night
                    </button>
                  </div>
                </div>
                <p className="mt-4 text-xs text-ink-60">
                  Current route: {getCity(result.originCity)?.name ?? result.originCity} →{" "}
                  {getCity(result.destinationCity)?.name ?? result.destinationCity} · {result.distanceKm} km ·{" "}
                  {formatDateTimeIST(result.generatedAt)} generated
                </p>
              </div>
                </section>
              </motion.div>
            </AnimatePresence>

            {/* Compare all */}
            <section>
              <h2 className="eyebrow text-ink-60">Compare all three plans</h2>
              <div className="mt-3 overflow-x-auto border border-ink/15">
                <table className="w-full min-w-[620px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-ink/15 bg-paper-deep">
                      <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-eyebrow text-ink-60">
                        Original plans
                      </th>
                      {result.plans.map((p) => (
                        <th key={p.planType} className={`px-4 py-3 text-left font-display text-base font-semibold ${p.planType === selectedType ? "text-ink" : "text-ink-60"}`}>
                          {p.label}
                          {p.recommended ? <span className="badge badge-signal ml-2">Rec.</span> : null}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      [
                        ["Total", (p) => formatINR(p.totalPaise)],
                        ["Per person", (p) => formatINR(p.perPersonPaise)],
                        ["Travel", (p) => `${p.transport.serviceName} · ${formatDuration(p.transport.travelHours)}`],
                        ["Stay", (p) => (p.hotel ? `${p.hotel.name} · ${p.hotel.distanceKm} km · ${p.hotel.nights}N` : "Day trip")],
                        ["Ticket", (p) => p.ticket.name],
                        ["Price confidence", (p) => p.costConfidence],
                        ["Budget", (p) => (p.withinBudget === null ? "No limit set" : p.withinBudget ? "Within budget" : `Over by ${formatINR(p.overBudgetByPaise)} pp`)],
                      ] as Array<[string, (p: GeneratedPlan) => string]>
                    ).map(([label, fn]) => (
                      <tr key={label} className="border-b border-ink/15 last:border-b-0">
                        <th scope="row" className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-eyebrow text-ink-60">
                          {label}
                        </th>
                        {result.plans.map((p) => (
                          <td key={p.planType} className={`tnum px-4 py-2.5 text-[13px] ${p.planType === selectedType ? "bg-ink-08 font-medium" : ""}`}>
                            {fn(p)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <p className="border-t border-ink/15 pt-5 text-xs leading-relaxed text-ink-60">{result.disclaimer}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

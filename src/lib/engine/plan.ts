// Deterministic trip recommendation engine.
// - Pure TypeScript: runs on the server (API) and in the browser (instant re-pricing).
// - Never invents live prices: every component carries a sourceType.
// - Hard constraints (dates, travel time, feasibility, budget) are enforced before ranking.

import { formatDuration, formatINR, formatMinutes } from "../format";
import { FOOD_RATES, getCity, getHotelsForCity, haversineKm } from "./catalog";
import { addDays, diffDays, isValidDateStr, istDateStr } from "./time";
import { buildTransportOptions } from "./transport";
import {
  PLAN_TYPES,
  type ComponentCategory,
  type CostConfidence,
  type EngineTicketType,
  type EventContext,
  type GeneratedPlan,
  type HotelOption,
  type PlanComponent,
  type PlanScores,
  type PlanSelection,
  type PlanType,
  type SourceType,
  type TransportOption,
  type TripInput,
  type TripResult,
} from "./types";

export class EngineError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "EngineError";
    this.code = code;
  }
}

export const ENGINE_DISCLAIMER =
  "All prices are development estimates, not live inventory or confirmed booking prices. Check fares, ticket prices and cancellation rules with the provider before you book.";

export const PLAN_LABELS: Record<PlanType, string> = {
  cheapest: "Saver",
  balanced: "Best balance",
  comfortable: "Comfort+",
};

export const PLAN_BLURBS: Record<PlanType, string> = {
  cheapest: "Lowest total cost we can find for your dates",
  balanced: "Best mix of cost, travel time and comfort",
  comfortable: "Faster travel and the best stay and seats",
};

const WEIGHTS: Record<PlanType, PlanScores["weights"]> = {
  cheapest: { cost: 0.65, time: 0.1, hotel: 0.1, quality: 0.05, feasibility: 0.1 },
  balanced: { cost: 0.35, time: 0.25, hotel: 0.2, quality: 0.1, feasibility: 0.1 },
  comfortable: { cost: 0.1, time: 0.2, hotel: 0.25, quality: 0.35, feasibility: 0.1 },
};

const CONTINGENCY_RATE = 0.05;
const MAX_TRAVELERS = 12;

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function sortTickets(event: EventContext): EngineTicketType[] {
  return [...event.ticketTypes].sort((a, b) => a.pricePaise - b.pricePaise);
}

export function ticketIndexFor(planType: PlanType, count: number): number {
  if (count <= 1) return 0;
  if (planType === "cheapest") return 0;
  if (planType === "comfortable") return count - 1;
  return Math.floor((count - 1) / 2);
}

export function defaultTripDates(event: EventContext): { departDate: string; returnDate: string } {
  const startDate = istDateStr(Date.parse(event.startsAt));
  const endDate = istDateStr(Date.parse(event.endsAt));
  return { departDate: addDays(startDate, -1), returnDate: addDays(endDate, 1) };
}

/**
 * Sensible starting dates for a route. Long routes need an extra travel day;
 * travellers already in the event city depart on the event day.
 */
export function suggestTripDates(event: EventContext, originCity: string): { departDate: string; returnDate: string } {
  const startDate = istDateStr(Date.parse(event.startsAt));
  const endDate = istDateStr(Date.parse(event.endsAt));
  const origin = getCity(originCity);
  const dest = getCity(event.city);
  let leadDays = 1;
  if (origin && dest) {
    const km = haversineKm(origin.lat, origin.lng, dest.lat, dest.lng);
    if (km < 60) leadDays = 0;
    else if (km >= 850) leadDays = 2;
  }
  return { departDate: addDays(startDate, -leadDays), returnDate: addDays(endDate, 1) };
}

function validateInput(event: EventContext, raw: TripInput): TripInput {
  const input: TripInput = {
    ...raw,
    eventId: event.id,
    originCity: raw.originCity.trim().toLowerCase(),
  };

  if (!Number.isInteger(input.travelers) || input.travelers < 1 || input.travelers > MAX_TRAVELERS) {
    throw new EngineError("INVALID_TRAVELERS", `Number of travellers must be between 1 and ${MAX_TRAVELERS}.`);
  }
  if (!isValidDateStr(input.departDate) || !isValidDateStr(input.returnDate)) {
    throw new EngineError("INVALID_DATES", "Enter valid departure and return dates.");
  }
  if (input.departDate > input.returnDate) {
    throw new EngineError("INVALID_DATES", "The return date must be on or after the departure date.");
  }
  if (!getCity(input.originCity)) {
    throw new EngineError("UNKNOWN_ORIGIN", "We do not cover that starting city yet.");
  }
  if (!getCity(event.city)) {
    throw new EngineError("UNKNOWN_CITY", "We do not cover the event city yet.");
  }
  if (event.ticketTypes.length === 0) {
    throw new EngineError("NO_TICKETS", "This event has no ticket options yet.");
  }
  const eventStartDate = istDateStr(Date.parse(event.startsAt));
  const eventEndDate = istDateStr(Date.parse(event.endsAt));
  if (input.departDate > eventStartDate) {
    throw new EngineError("DEPART_AFTER_EVENT", "Departure date must be on or before the event starts.");
  }
  if (input.returnDate < eventEndDate) {
    throw new EngineError("RETURN_BEFORE_EVENT", "Return date must be on or after the event ends.");
  }
  if (input.budgetPerPersonPaise !== null && (!Number.isFinite(input.budgetPerPersonPaise) || input.budgetPerPersonPaise <= 0)) {
    throw new EngineError("INVALID_BUDGET", "Enter a budget above ₹0 per person, or leave it blank.");
  }
  if (input.maxTravelHours !== null && (!Number.isFinite(input.maxTravelHours) || input.maxTravelHours <= 0 || input.maxTravelHours > 48)) {
    throw new EngineError("INVALID_MAX_HOURS", "Maximum travel time must be between 1 and 48 hours.");
  }
  return input;
}

interface CandidateTotals {
  transportPaise: number;
  hotelPaise: number;
  ticketPaise: number;
  foodPaise: number;
  localPaise: number;
  subtotalPaise: number;
  contingencyPaise: number;
  totalPaise: number;
  perPersonPaise: number;
  foodDays: number;
  bufferMin: number;
}

interface Candidate {
  planType: PlanType;
  ticketIndex: number;
  transport: TransportOption;
  hotel: HotelOption;
  hotelNights: number;
  rooms: number;
  hotelDistanceKm: number;
  totals: CandidateTotals;
  withinBudget: boolean | null;
  scores: PlanScores;
}

function allowedHotels(input: TripInput, citySlug: string): HotelOption[] {
  const all = getHotelsForCity(citySlug);
  const preferred = all.filter((h) => h.tier === input.hotelPref);
  return preferred.length > 0 ? preferred : all;
}

function makeCandidate(
  event: EventContext,
  input: TripInput,
  planType: PlanType,
  ticketIndex: number,
  transport: TransportOption,
  hotel: HotelOption,
  sortedTickets: EngineTicketType[],
): Candidate | null {
  const dest = getCity(event.city);
  if (!dest) return null;
  const arrivalDate = istDateStr(Date.parse(transport.outArriveAt));
  const hotelNights = diffDays(arrivalDate, input.returnDate);
  if (hotelNights < 0) return null;

  const rooms = Math.ceil(input.travelers / 2);
  const ticket = sortedTickets[ticketIndex];
  const foodRate = FOOD_RATES[input.foodPref];
  const foodDays = Math.max(1, diffDays(input.departDate, input.returnDate) + 1);

  const transportPaise = transport.perPersonRoundTripPaise * input.travelers;
  const hotelPaise = hotel.pricePerNightPaise * hotelNights * rooms;
  const ticketPaise = ticket.pricePaise * input.travelers;
  const foodPaise = foodRate.perDayPaise * foodDays * input.travelers;
  const localPaise = dest.transferPaise * 2 + dest.localDayPaise * foodDays * input.travelers;

  const subtotalPaise = transportPaise + hotelPaise + ticketPaise + foodPaise + localPaise;
  const contingencyPaise = Math.round((subtotalPaise * CONTINGENCY_RATE) / 1000) * 1000; // nearest ₹10
  const totalPaise = subtotalPaise + contingencyPaise;
  const perPersonPaise = Math.round(totalPaise / input.travelers);

  const bufferMin = Math.round((Date.parse(event.startsAt) - Date.parse(transport.outArriveAt)) / 60000);
  const withinBudget = input.budgetPerPersonPaise === null ? null : perPersonPaise <= input.budgetPerPersonPaise;
  const hotelDistanceKm = round1(haversineKm(hotel.lat, hotel.lng, event.venueLat, event.venueLng));

  return {
    planType,
    ticketIndex,
    transport,
    hotel,
    hotelNights,
    rooms,
    hotelDistanceKm,
    totals: {
      transportPaise,
      hotelPaise,
      ticketPaise,
      foodPaise,
      localPaise,
      subtotalPaise,
      contingencyPaise,
      totalPaise,
      perPersonPaise,
      foodDays,
      bufferMin,
    },
    withinBudget,
    scores: {
      total: 0,
      cost: 0,
      time: 0,
      hotel: 0,
      quality: 0,
      feasibility: 0,
      weights: WEIGHTS[planType],
    },
  };
}

function scorePool(pool: Candidate[], input: TripInput, ticketCount: number): void {
  if (pool.length === 0) return;
  const totals = pool.map((c) => c.totals.totalPaise);
  const minTotal = Math.min(...totals);
  const maxTotal = Math.max(...totals);
  const times = pool.map((c) => c.transport.travelHours);
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);
  const foodQuality: Record<TripInput["foodPref"], number> = { affordable: 0.35, mixed: 0.7, premium: 1 };

  for (const c of pool) {
    const w = c.scores.weights;
    const cost = maxTotal > minTotal ? (maxTotal - c.totals.totalPaise) / (maxTotal - minTotal) : 1;
    const time = maxTime > minTime ? 1 - (c.transport.travelHours - minTime) / (maxTime - minTime) : 1;
    const hotel = c.hotelNights === 0 ? 0.85 : clamp01(1 - c.hotelDistanceKm / 15);
    const ratingScore = clamp01((c.hotel.rating - 3) / 2);
    const ticketQuality = ticketCount <= 1 ? 0.5 : c.ticketIndex / (ticketCount - 1);
    const quality =
      0.45 * c.transport.comfort + 0.2 * ratingScore + 0.2 * foodQuality[input.foodPref] + 0.15 * ticketQuality;
    const feasibility = c.totals.bufferMin >= 240 ? 1 : c.totals.bufferMin >= 120 ? 0.92 : 0.82;
    const total = w.cost * cost + w.time * time + w.hotel * hotel + w.quality * quality + w.feasibility * feasibility;
    c.scores = { ...c.scores, total: round1(total * 1000) / 1000, cost: round1(cost * 100) / 100, time: round1(time * 100) / 100, hotel: round1(hotel * 100) / 100, quality: round1(quality * 100) / 100, feasibility: round1(feasibility * 100) / 100 };
  }
}

function deriveConfidence(sources: SourceType[]): CostConfidence {
  const liveish = sources.filter((s) => s === "live_provider" || s === "verified").length;
  const estimated = sources.filter((s) => s === "estimated").length;
  const demo = sources.filter((s) => s === "demo").length;
  if (liveish === sources.length) return "live";
  if (liveish > 0) return "mixed";
  if (estimated === 0 && demo === sources.length) return "demo";
  return "estimated";
}

function bookingUrlFor(offerRef: string): string {
  return `/r/${encodeURIComponent(offerRef)}`;
}

function assemblePlan(
  event: EventContext,
  input: TripInput,
  c: Candidate,
  sortedTickets: EngineTicketType[],
  opts: { recommended: boolean; explanation: string },
): GeneratedPlan {
  const ticket = sortedTickets[c.ticketIndex];
  const ticketSource: SourceType = ticket.sourceType ?? event.ticketSourceType ?? "demo";
  const foodRate = FOOD_RATES[input.foodPref];
  const travelers = input.travelers;
  const nights = c.hotelNights;
  const dist = c.hotelDistanceKm;
  const t = c.totals;

  const components: PlanComponent[] = [];
  const bookingLinks: GeneratedPlan["bookingLinks"] = [];

  // Ticket
  const ticketRef = `tkt:${event.id}:${c.ticketIndex}`;
  components.push({
    category: "ticket",
    label: `Event ticket — ${ticket.name}`,
    detail: `${travelers} × ${formatINR(ticket.pricePaise)}`,
    pricePaise: t.ticketPaise,
    sourceType: ticketSource,
    providerSlug: "dev-tickets",
    offerRef: ticketRef,
    bookingUrl: bookingUrlFor(ticketRef),
  });

  // Transport
  components.push({
    category: "transport",
    label: `Travel — ${c.transport.serviceName}`,
    detail: `Round trip for ${travelers} · ${formatDuration(c.transport.travelHours)} each way`,
    pricePaise: t.transportPaise,
    sourceType: c.transport.sourceType,
    providerSlug: c.transport.providerSlug,
    offerRef: c.transport.offerRef,
    bookingUrl: bookingUrlFor(c.transport.offerRef),
  });

  // Hotel (only when a night is needed)
  if (nights > 0) {
    components.push({
      category: "hotel",
      label: `Stay — ${c.hotel.name}`,
      detail: `${c.hotel.area} · ${nights} night${nights === 1 ? "" : "s"} × ${c.rooms} room${c.rooms === 1 ? "" : "s"} · ${dist} km from ${event.venueName}`,
      pricePaise: t.hotelPaise,
      sourceType: c.hotel.sourceType,
      providerSlug: c.hotel.providerSlug,
      offerRef: c.hotel.offerRef,
      bookingUrl: bookingUrlFor(c.hotel.offerRef),
    });
  }

  // Food
  components.push({
    category: "food",
    label: `Food — ${foodRate.label}`,
    detail: `${foodRate.detail} · ${t.foodDays} day${t.foodDays === 1 ? "" : "s"} for ${travelers}`,
    pricePaise: t.foodPaise,
    sourceType: "estimated",
    providerSlug: "dev-food",
    offerRef: "food:estimate",
  });

  // Local transport
  components.push({
    category: "local_transport",
    label: "Local transport",
    detail: `Station/airport transfers + local travel for ${t.foodDays} day${t.foodDays === 1 ? "" : "s"}`,
    pricePaise: t.localPaise,
    sourceType: "estimated",
    providerSlug: "dev-local",
    offerRef: "local:estimate",
  });

  // Contingency
  components.push({
    category: "contingency",
    label: "Contingency buffer (5%)",
    detail: "Small price changes and on-trip extras",
    pricePaise: t.contingencyPaise,
    sourceType: "estimated",
  });

  for (const comp of components) {
    if (comp.offerRef && comp.providerSlug && comp.bookingUrl) {
      bookingLinks.push({
        category: comp.category as ComponentCategory,
        label: comp.label,
        providerSlug: comp.providerSlug,
        offerRef: comp.offerRef,
        url: comp.bookingUrl,
      });
    }
  }

  const costConfidence = deriveConfidence(components.map((x) => x.sourceType));

  const highlights: string[] = [
    `${c.transport.serviceName} arrives ${formatMinutes(t.bufferMin)} before the event starts`,
    nights > 0
      ? `${nights} night${nights === 1 ? "" : "s"} at ${c.hotel.name}, ${dist} km from ${event.venueName}`
      : "No stay needed — you are back home the same day",
    `Tickets: ${ticket.name} at ${formatINR(ticket.pricePaise)} each`,
  ];
  if (input.budgetPerPersonPaise !== null) {
    if (c.withinBudget) {
      highlights.push(`Within budget — ${formatINR(input.budgetPerPersonPaise - t.perPersonPaise)} per person to spare`);
    } else {
      highlights.push(`Over budget by ${formatINR(t.perPersonPaise - input.budgetPerPersonPaise)} per person`);
    }
  }

  return {
    planType: c.planType,
    label: PLAN_LABELS[c.planType],
    recommended: opts.recommended,
    totalPaise: t.totalPaise,
    perPersonPaise: t.perPersonPaise,
    withinBudget: c.withinBudget,
    overBudgetByPaise:
      input.budgetPerPersonPaise !== null ? Math.max(0, t.perPersonPaise - input.budgetPerPersonPaise) : 0,
    costConfidence,
    components,
    transport: { ...c.transport, totalPaise: t.transportPaise },
    hotel:
      nights > 0
        ? { ...c.hotel, distanceKm: dist, nights, rooms: c.rooms, totalPaise: t.hotelPaise }
        : null,
    ticket: {
      name: ticket.name,
      ticketIndex: c.ticketIndex,
      unitPricePaise: ticket.pricePaise,
      count: travelers,
      totalPaise: t.ticketPaise,
      sourceType: ticketSource,
    },
    food: {
      preference: input.foodPref,
      label: foodRate.label,
      detail: foodRate.detail,
      ratePerDayPaise: foodRate.perDayPaise,
      days: t.foodDays,
      totalPaise: t.foodPaise,
      sourceType: "estimated",
    },
    localTransport: {
      totalPaise: t.localPaise,
      detail: `Transfers + local travel for ${t.foodDays} day${t.foodDays === 1 ? "" : "s"}`,
      sourceType: "estimated",
    },
    contingency: {
      percent: 5,
      totalPaise: t.contingencyPaise,
      sourceType: "estimated",
    },
    travelHours: c.transport.travelHours,
    hotelNights: nights,
    foodDays: t.foodDays,
    explanation: opts.explanation,
    highlights,
    score: c.scores,
    bookingLinks,
    selection: {
      planType: c.planType,
      transportId: c.transport.id,
      hotelId: c.hotel.id,
      ticketIndex: c.ticketIndex,
    },
  };
}

function explain(event: EventContext, input: TripInput, c: Candidate, sortedTickets: EngineTicketType[]): string {
  const ticket = sortedTickets[c.ticketIndex];
  const nightsText = c.hotelNights === 0 ? "a day trip" : `${c.hotelNights} night${c.hotelNights === 1 ? "" : "s"}`;
  const over =
    input.budgetPerPersonPaise !== null && !c.withinBudget && c.withinBudget !== null
      ? ` It is ${formatINR(c.totals.perPersonPaise - input.budgetPerPersonPaise)} per person over your budget.`
      : "";
  if (c.planType === "cheapest") {
    return `Lowest total cost: ${c.transport.serviceName} + ${c.hotel.name} (${nightsText}) brings the trip to ${formatINR(c.totals.totalPaise)} for ${input.travelers} traveller${input.travelers === 1 ? "" : "s"}.${over}`;
  }
  if (c.planType === "balanced") {
    return `Balances cost, travel time and comfort: ${c.transport.serviceName} (${formatDuration(c.transport.travelHours)}), ${c.hotel.name} ${c.hotelDistanceKm} km from ${event.venueName}, and ${ticket.name} tickets.${over}`;
  }
  return `Prioritises time and comfort: ${c.transport.serviceName} (${formatDuration(c.transport.travelHours)}) and ${c.hotel.name}, rated ${c.hotel.rating.toFixed(1)}★, ${c.hotelDistanceKm} km from ${event.venueName}.${over}`;
}

export function generateTripPlans(event: EventContext, rawInput: TripInput): TripResult {
  const input = validateInput(event, rawInput);
  const dest = getCity(event.city);
  const origin = getCity(input.originCity);
  if (!dest || !origin) throw new EngineError("UNKNOWN_CITY", "This route is not covered yet.");

  const tb = buildTransportOptions(
    event,
    input.originCity,
    input.departDate,
    input.returnDate,
    input.transportPref,
    input.maxTravelHours,
  );
  const notes = [...tb.notes];
  if (tb.options.length === 0) {
    throw new EngineError("NO_TRANSPORT", notes[0] ?? "No travel option works for these dates. Try departing earlier.");
  }

  const sortedTickets = sortTickets(event);
  const hotels = allowedHotels(input, event.city);

  const allCandidates: Candidate[] = [];
  const poolByType: Record<PlanType, Candidate[]> = { cheapest: [], balanced: [], comfortable: [] };

  for (const planType of PLAN_TYPES) {
    const ticketIndex = ticketIndexFor(planType, sortedTickets.length);
    const pool: Candidate[] = [];
    for (const opt of tb.options) {
      for (const h of hotels) {
        const cand = makeCandidate(event, input, planType, ticketIndex, opt, h, sortedTickets);
        if (!cand) continue;
        pool.push(cand);
      }
    }
    scorePool(pool, input, sortedTickets.length);
    poolByType[planType] = pool;
    allCandidates.push(...pool);
  }

  const chosen: Partial<Record<PlanType, Candidate>> = {};
  for (const planType of PLAN_TYPES) {
    const pool = poolByType[planType];
    if (pool.length === 0) {
      notes.push(`No ${PLAN_LABELS[planType]} plan is possible for these dates.`);
      continue;
    }
    // Hard budget constraint: if any candidate fits the budget, only consider those.
    const within = input.budgetPerPersonPaise === null ? pool : pool.filter((c) => c.withinBudget === true);
    const usable = within.length > 0 ? within : pool;

    if (planType === "cheapest") {
      const sorted = [...usable].sort(
        (a, b) =>
          a.totals.totalPaise - b.totals.totalPaise ||
          a.transport.travelHours - b.transport.travelHours ||
          a.transport.id.localeCompare(b.transport.id) ||
          a.hotel.id.localeCompare(b.hotel.id),
      );
      chosen.cheapest = sorted[0];
    } else {
      const best = usable.reduce((acc, c) => {
        if (c.scores.total > acc.scores.total + 1e-9) return c;
        if (Math.abs(c.scores.total - acc.scores.total) <= 1e-9 && c.totals.totalPaise < acc.totals.totalPaise) return c;
        if (
          Math.abs(c.scores.total - acc.scores.total) <= 1e-9 &&
          c.totals.totalPaise === acc.totals.totalPaise &&
          c.transport.id.localeCompare(acc.transport.id) < 0
        ) {
          return c;
        }
        return acc;
      });
      chosen[planType] = best;
    }
  }

  // Recommended plan: best balance, or the first plan that fits the budget.
  let recommendedType: PlanType | null = null;
  for (const t of ["balanced", "cheapest", "comfortable"] as PlanType[]) {
    const c = chosen[t];
    if (!c) continue;
    if (input.budgetPerPersonPaise === null || c.withinBudget === true) {
      recommendedType = t;
      break;
    }
  }

  const plans: GeneratedPlan[] = [];
  for (const planType of PLAN_TYPES) {
    const c = chosen[planType];
    if (!c) continue;
    plans.push(
      assemblePlan(event, input, c, sortedTickets, {
        recommended: recommendedType === planType,
        explanation: explain(event, input, c, sortedTickets),
      }),
    );
  }

  if (plans.length === 0) {
    throw new EngineError("NO_PLAN", "No feasible trip plan was found for these inputs.");
  }

  let budgetMessage: string | null = null;
  if (input.budgetPerPersonPaise !== null && recommendedType === null) {
    const minOver = Math.min(...plans.map((p) => p.overBudgetByPaise));
    budgetMessage = `No plan fits ${formatINR(input.budgetPerPersonPaise)} per person. The closest option is ${formatINR(minOver)} per person over budget — try a cheaper stay, another travel mode, or one night less.`;
  }

  return {
    eventId: event.id,
    currency: "INR",
    generatedAt: new Date().toISOString(),
    input,
    originCity: origin.slug,
    destinationCity: dest.slug,
    distanceKm: Math.round(tb.distanceKm),
    plans,
    alternatives: {
      transport: tb.options,
      hotels,
    },
    recommendation: recommendedType,
    budgetMessage,
    notes,
    disclaimer: ENGINE_DISCLAIMER,
  };
}

/**
 * Re-price a plan after the user swaps a single component (transport, hotel or ticket).
 * Same deterministic formulas as the generator — the total always matches the components.
 */
export function buildCustomPlan(event: EventContext, rawInput: TripInput, selection: PlanSelection): GeneratedPlan {
  const input = validateInput(event, rawInput);
  const tb = buildTransportOptions(
    event,
    input.originCity,
    input.departDate,
    input.returnDate,
    input.transportPref,
    input.maxTravelHours,
  );
  const transport = tb.options.find((o) => o.id === selection.transportId);
  if (!transport) {
    throw new EngineError("UNKNOWN_OPTION", "That travel option is not available for these dates and cities.");
  }
  const hotels = allowedHotels(input, event.city);
  const hotel = hotels.find((h) => h.id === selection.hotelId);
  if (!hotel) {
    throw new EngineError("UNKNOWN_OPTION", "That stay option is not available for this trip.");
  }
  const sortedTickets = sortTickets(event);
  const ticketIndex = Math.max(0, Math.min(sortedTickets.length - 1, selection.ticketIndex));
  const planType: PlanType = PLAN_TYPES.includes(selection.planType) ? selection.planType : "balanced";
  const cand = makeCandidate(event, input, planType, ticketIndex, transport, hotel, sortedTickets);
  if (!cand) {
    throw new EngineError("INFEASIBLE", "This combination does not work with your dates. Try another travel option.");
  }

  // Scores for a custom edit: simple fixed normalisation (used only for explanation display).
  const perPerson = cand.totals.perPersonPaise;
  const budget = input.budgetPerPersonPaise;
  const costScore = budget ? clamp01(1 - perPerson / budget) : 0.5;
  const timeScore = clamp01(1 - transport.travelHours / 24);
  const hotelScore = cand.hotelNights === 0 ? 0.85 : clamp01(1 - cand.hotelDistanceKm / 15);
  const quality =
    0.45 * transport.comfort +
    0.2 * clamp01((hotel.rating - 3) / 2) +
    0.2 * ({ affordable: 0.35, mixed: 0.7, premium: 1 } as const)[input.foodPref] +
    0.15 * (sortedTickets.length <= 1 ? 0.5 : ticketIndex / (sortedTickets.length - 1));
  const feasibility = cand.totals.bufferMin >= 240 ? 1 : cand.totals.bufferMin >= 120 ? 0.92 : 0.82;
  const w = WEIGHTS[planType];
  cand.scores = {
    total: round1((w.cost * costScore + w.time * timeScore + w.hotel * hotelScore + w.quality * quality + w.feasibility * feasibility) * 1000) / 1000,
    cost: round1(costScore * 100) / 100,
    time: round1(timeScore * 100) / 100,
    hotel: round1(hotelScore * 100) / 100,
    quality: round1(quality * 100) / 100,
    feasibility: round1(feasibility * 100) / 100,
    weights: w,
  };

  const nightsText = cand.hotelNights === 0 ? "a day trip" : `${cand.hotelNights} night${cand.hotelNights === 1 ? "" : "s"}`;
  const over =
    budget !== null && cand.withinBudget === false
      ? ` It is ${formatINR(cand.totals.perPersonPaise - budget)} per person over your budget.`
      : "";
  return assemblePlan(event, input, cand, sortedTickets, {
    recommended: false,
    explanation: `Your edited plan: ${transport.serviceName} + ${hotel.name} (${nightsText}) totals ${formatINR(cand.totals.totalPaise)} for ${input.travelers} traveller${input.travelers === 1 ? "" : "s"}.${over}`,
  });
}

// Transport option builder — deterministic development estimates.
// These are NOT live fares. Every option carries sourceType "estimated".

import { getCity, haversineKm } from "./catalog";
import type { EventContext, TransportOption, TransportPref } from "./types";
import { HOUR_MS, MINUTE_MS, istDateStr, istDateTimeMs } from "./time";

export interface TransportBuildResult {
  options: TransportOption[];
  notes: string[];
  distanceKm: number;
  originName: string;
  destName: string;
}

interface SurfaceClass {
  mode: "train" | "bus";
  slug: string;
  name: string;
  operator: string;
  providerSlug: string;
  ratePerKm: number;
  baseFare: number;
  minFare: number;
  speedKmh: number;
  overheadH: number;
  comfort: number;
  overnightFromH: number;
  dayDepart: [number, number];
  nightDepart: [number, number];
  minKm: number;
  maxKm: number;
}

const TRAIN_CLASSES: SurfaceClass[] = [
  {
    mode: "train", slug: "sl", name: "Sleeper class (SL)", operator: "Demo Rail Network", providerSlug: "dev-rail",
    ratePerKm: 0.45, baseFare: 25, minFare: 180, speedKmh: 52, overheadH: 0.6, comfort: 0.45,
    overnightFromH: 9, dayDepart: [6, 40], nightDepart: [17, 30], minKm: 120, maxKm: 2600,
  },
  {
    mode: "train", slug: "3a", name: "AC 3-Tier (3A)", operator: "Demo Rail Network", providerSlug: "dev-rail",
    ratePerKm: 1.2, baseFare: 45, minFare: 480, speedKmh: 56, overheadH: 0.6, comfort: 0.7,
    overnightFromH: 9, dayDepart: [6, 40], nightDepart: [17, 30], minKm: 120, maxKm: 2600,
  },
  {
    mode: "train", slug: "2a", name: "AC 2-Tier (2A)", operator: "Demo Rail Network", providerSlug: "dev-rail",
    ratePerKm: 1.75, baseFare: 60, minFare: 720, speedKmh: 60, overheadH: 0.6, comfort: 0.85,
    overnightFromH: 9, dayDepart: [6, 40], nightDepart: [17, 30], minKm: 120, maxKm: 2600,
  },
];

const BUS_CLASSES: SurfaceClass[] = [
  {
    mode: "bus", slug: "sleeper", name: "Sleeper bus (non-AC)", operator: "Demo Roadways", providerSlug: "dev-road",
    ratePerKm: 0.85, baseFare: 20, minFare: 280, speedKmh: 42, overheadH: 0.8, comfort: 0.5,
    overnightFromH: 8, dayDepart: [7, 30], nightDepart: [21, 0], minKm: 70, maxKm: 1500,
  },
  {
    mode: "bus", slug: "volvo", name: "AC Volvo sleeper", operator: "Demo Roadways", providerSlug: "dev-road",
    ratePerKm: 1.55, baseFare: 40, minFare: 550, speedKmh: 48, overheadH: 0.8, comfort: 0.68,
    overnightFromH: 8, dayDepart: [7, 30], nightDepart: [21, 0], minKm: 70, maxKm: 1500,
  },
];

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

const PREF_LABELS: Record<TransportPref, string> = {
  any: "any",
  train: "train",
  bus: "bus",
  flight: "flight",
};

/**
 * Build all feasible transport options for an event trip.
 * Feasibility = the outbound service arrives at least 60 minutes before the event starts.
 */
export function buildTransportOptions(
  event: EventContext,
  originSlug: string,
  departDate: string,
  returnDate: string,
  pref: TransportPref,
  maxTravelHours: number | null,
): TransportBuildResult {
  const origin = getCity(originSlug);
  const dest = getCity(event.city);
  if (!origin || !dest) {
    return { options: [], notes: ["One of these cities is not covered yet."], distanceKm: 0, originName: originSlug, destName: event.city };
  }

  const directKm = haversineKm(origin.lat, origin.lng, dest.lat, dest.lng);
  const surfaceKm = directKm * 1.2;
  const eventStartMs = Date.parse(event.startsAt);
  const eventEndMs = Date.parse(event.endsAt);
  const eventEndDate = istDateStr(eventEndMs);
  const returnBaseMs = returnDate === eventEndDate ? eventEndMs + 90 * MINUTE_MS : istDateTimeMs(returnDate, 11, 0);

  const notes: string[] = [];
  const options: TransportOption[] = [];

  // Same city (or a very short hop): no intercity travel is needed.
  if (directKm < 60) {
    const outDepart = eventStartMs - 90 * MINUTE_MS;
    const outArrive = eventStartMs - 40 * MINUTE_MS;
    const retDepart = eventEndMs + 45 * MINUTE_MS;
    const retArrive = eventEndMs + 95 * MINUTE_MS;
    options.push({
      id: "local",
      mode: "local",
      serviceName: "No intercity travel — you are already in the event city",
      operator: "Self arranged",
      distanceKm: 0,
      travelHours: 0.8,
      outDepartAt: new Date(outDepart).toISOString(),
      outArriveAt: new Date(outArrive).toISOString(),
      retDepartAt: new Date(retDepart).toISOString(),
      retArriveAt: new Date(retArrive).toISOString(),
      perPersonOneWayPaise: 0,
      perPersonRoundTripPaise: 0,
      comfort: 0.85,
      sourceType: "estimated",
      providerSlug: "dev-local",
      offerRef: "tr:local:estimate",
    });
    if (pref !== "any") {
      notes.push(`You are already in ${dest.name}, so no ${PREF_LABELS[pref]} ticket is needed. Local travel is included.`);
    }
    return { options, notes, distanceKm: directKm, originName: origin.name, destName: dest.name };
  }

  let infeasible = 0;

  const pushIntercity = (params: {
    mode: TransportOption["mode"];
    id: string;
    serviceName: string;
    operator: string;
    providerSlug: string;
    offerRef: string;
    km: number;
    fareRupees: number;
    hours: number;
    comfort: number;
    departHour: number;
    departMinute: number;
  }) => {
    const outDepart = istDateTimeMs(departDate, params.departHour, params.departMinute);
    const outArrive = outDepart + params.hours * HOUR_MS;
    const bufferMin = (eventStartMs - outArrive) / MINUTE_MS;
    if (bufferMin < 60) {
      infeasible += 1;
      return;
    }
    const oneWayPaise = Math.round(params.fareRupees / 10) * 10 * 100;
    const retDepart = returnBaseMs;
    const retArrive = retDepart + params.hours * HOUR_MS;
    options.push({
      id: params.id,
      mode: params.mode,
      serviceName: params.serviceName,
      operator: params.operator,
      distanceKm: round1(params.km),
      travelHours: round1(params.hours),
      outDepartAt: new Date(outDepart).toISOString(),
      outArriveAt: new Date(outArrive).toISOString(),
      retDepartAt: new Date(retDepart).toISOString(),
      retArriveAt: new Date(retArrive).toISOString(),
      perPersonOneWayPaise: oneWayPaise,
      perPersonRoundTripPaise: oneWayPaise * 2,
      comfort: params.comfort,
      sourceType: "estimated",
      providerSlug: params.providerSlug,
      offerRef: params.offerRef,
    });
  };

  // Trains and buses
  for (const cls of [...TRAIN_CLASSES, ...BUS_CLASSES]) {
    if (surfaceKm < cls.minKm || surfaceKm > cls.maxKm) continue;
    const hours = surfaceKm / cls.speedKmh + cls.overheadH;
    const fare = Math.max(cls.minFare, cls.baseFare + cls.ratePerKm * surfaceKm);
    const [depHour, depMin] = hours >= cls.overnightFromH ? cls.nightDepart : cls.dayDepart;
    pushIntercity({
      mode: cls.mode,
      id: `${cls.mode}:${cls.slug}`,
      serviceName: cls.name,
      operator: cls.operator,
      providerSlug: cls.providerSlug,
      offerRef: `tr:${cls.mode}:${cls.slug}`,
      km: surfaceKm,
      fareRupees: fare,
      hours,
      comfort: cls.comfort,
      departHour: depHour,
      departMinute: depMin,
    });
  }

  // Flights
  if (directKm >= 200) {
    const hours = directKm / 700 + 2.5;
    const fareRaw = Math.max(3000, 2300 + 4.0 * directKm);
    const fare = Math.round(fareRaw / 50) * 50;
    pushIntercity({
      mode: "flight",
      id: "flight:economy",
      serviceName: "Economy flight",
      operator: "Demo Air",
      providerSlug: "dev-air",
      offerRef: "tr:flight:economy",
      km: directKm,
      fareRupees: fare,
      hours,
      comfort: 0.95,
      departHour: 8,
      departMinute: 15,
    });
  }

  let finalOptions = options.sort(
    (a, b) => a.perPersonRoundTripPaise - b.perPersonRoundTripPaise || a.travelHours - b.travelHours,
  );

  // Hard constraint: maximum travel time
  if (maxTravelHours !== null && maxTravelHours > 0) {
    const within = finalOptions.filter((o) => o.travelHours <= maxTravelHours);
    if (within.length === 0) {
      return {
        options: [],
        notes: [
          `No ${PREF_LABELS[pref] === "any" ? "" : PREF_LABELS[pref] + " "}option reaches ${dest.name} within ${maxTravelHours} hours. Increase the limit or choose another mode.`,
        ],
        distanceKm: directKm,
        originName: origin.name,
        destName: dest.name,
      };
    }
    finalOptions = within;
  }

  // Soft filter: preferred mode (falls back to all modes with a note)
  if (pref !== "any") {
    const byMode = finalOptions.filter((o) => o.mode === pref);
    if (byMode.length > 0) {
      finalOptions = byMode;
    } else if (finalOptions.length > 0) {
      notes.push(`No ${PREF_LABELS[pref]} option works for this route in time. Showing all travel modes instead.`);
    }
  }

  if (infeasible > 0) {
    notes.push(
      `${infeasible} travel option${infeasible === 1 ? "" : "s"} not included: ${infeasible === 1 ? "it arrives" : "they arrive"} less than an hour before the event starts. Try departing one day earlier.`,
    );
  }

  return { options: finalOptions, notes, distanceKm: directKm, originName: origin.name, destName: dest.name };
}

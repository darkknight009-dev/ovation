import { describe, expect, it } from "vitest";
import { buildCustomPlan, EngineError, generateTripPlans, suggestTripDates } from "@/lib/engine/plan";
import type { EventContext, GeneratedPlan, TripInput } from "@/lib/engine/types";
import { formatINR, rupeesToPaise } from "@/lib/format";

const arenaEvent: EventContext = {
  id: "evt_arena",
  title: "Afterhours Arena Night: Mumbai",
  city: "mumbai",
  venueName: "NSCI Dome, Worli",
  venueLat: 19.0176,
  venueLng: 72.818,
  startsAt: "2027-01-30T19:30:00+05:30",
  endsAt: "2027-01-30T23:30:00+05:30",
  ticketTypes: [
    { name: "Stand", pricePaise: 150000, sourceType: "demo" },
    { name: "Floor", pricePaise: 300000, sourceType: "demo" },
    { name: "Front Pit", pricePaise: 550000, sourceType: "demo" },
  ],
  ticketSourceType: "demo",
};

const summitEvent: EventContext = {
  id: "evt_summit",
  title: "Design & Ideas Summit 2027",
  city: "delhi",
  venueName: "India Habitat Centre",
  venueLat: 28.5845,
  venueLng: 77.2225,
  startsAt: "2027-03-13T10:00:00+05:30",
  endsAt: "2027-03-13T18:00:00+05:30",
  ticketTypes: [
    { name: "Day Pass", pricePaise: 120000, sourceType: "demo" },
    { name: "Day Pass + Workshops", pricePaise: 250000, sourceType: "demo" },
  ],
  ticketSourceType: "demo",
};

function arenaInput(overrides: Partial<TripInput> = {}): TripInput {
  const d = suggestTripDates(arenaEvent, "chandigarh");
  return {
    eventId: arenaEvent.id,
    originCity: "chandigarh",
    travelers: 2,
    departDate: d.departDate,
    returnDate: d.returnDate,
    budgetPerPersonPaise: 2000000, // ₹20,000 per person
    maxTravelHours: null,
    transportPref: "any",
    hotelPref: "budget",
    foodPref: "mixed",
    ...overrides,
  };
}

function sumComponents(p: GeneratedPlan): number {
  return p.components.reduce((s, c) => s + c.pricePaise, 0);
}

describe("generateTripPlans — Chandigarh to Mumbai arena night", () => {
  const result = generateTripPlans(arenaEvent, arenaInput());

  it("returns the three plan types", () => {
    expect(result.plans.map((p) => p.planType)).toEqual(["cheapest", "balanced", "comfortable"]);
    expect(result.currency).toBe("INR");
    expect(result.destinationCity).toBe("mumbai");
  });

  it("suggested dates leave enough time for long routes", () => {
    // Chandigarh → Mumbai needs two travel days before the event
    expect(result.input.departDate).toBe("2027-01-28");
    expect(result.input.returnDate).toBe("2027-01-31");
  });

  it("every plan is fully itemised and adds up exactly", () => {
    for (const plan of result.plans) {
      expect(sumComponents(plan)).toBe(plan.totalPaise);
      expect(plan.totalPaise).toBe(plan.components.reduce((s, c) => s + c.pricePaise, 0));
      const categories = plan.components.map((c) => c.category);
      expect(categories).toContain("ticket");
      expect(categories).toContain("transport");
      expect(categories).toContain("hotel");
      expect(categories).toContain("food");
      expect(categories).toContain("local_transport");
      expect(categories).toContain("contingency");
      expect(plan.perPersonPaise).toBe(Math.round(plan.totalPaise / plan.ticket.count));
      expect(Number.isInteger(plan.totalPaise)).toBe(true);
    }
  });

  it("labels every source and never claims live data", () => {
    for (const plan of result.plans) {
      expect(plan.costConfidence).toBe("estimated");
      for (const c of plan.components) {
        expect(c.sourceType).not.toBe("live_provider");
        expect(c.sourceType).not.toBe("verified");
      }
    }
  });

  it("keeps saver ≤ balanced ≤ comfort in total cost", () => {
    const [cheapest, balanced, comfortable] = result.plans;
    expect(cheapest.totalPaise).toBeLessThanOrEqual(balanced.totalPaise);
    expect(balanced.totalPaise).toBeLessThanOrEqual(comfortable.totalPaise);
  });

  it("recommends the balanced plan when it fits the budget", () => {
    const recommended = result.plans.filter((p) => p.recommended);
    expect(recommended).toHaveLength(1);
    expect(result.recommendation).toBe("balanced");
    expect(recommended[0].withinBudget).toBe(true);
    expect(result.budgetMessage).toBeNull();
  });

  it("explains each plan in plain language", () => {
    for (const plan of result.plans) {
      expect(plan.explanation.length).toBeGreaterThan(30);
      expect(plan.highlights.length).toBeGreaterThanOrEqual(3);
      expect(plan.bookingLinks.length).toBeGreaterThanOrEqual(3);
      for (const link of plan.bookingLinks) {
        expect(link.url.startsWith("/r/")).toBe(true);
      }
    }
  });

  it("returns swap alternatives for editing", () => {
    expect(result.alternatives.transport.length).toBeGreaterThanOrEqual(2);
    expect(result.alternatives.hotels.length).toBe(2); // two budget hotels in Mumbai
    for (const h of result.alternatives.hotels) {
      expect(h.tier).toBe("budget");
    }
  });
});

describe("hard constraints", () => {
  it("never recommends a plan over budget, and says why", () => {
    const result = generateTripPlans(arenaEvent, arenaInput({ budgetPerPersonPaise: 500000 })); // ₹5,000 pp
    expect(result.recommendation).toBeNull();
    expect(result.budgetMessage).toMatch(/No plan fits/);
    for (const plan of result.plans) {
      expect(plan.withinBudget).toBe(false);
      expect(plan.recommended).toBe(false);
      expect(plan.overBudgetByPaise).toBeGreaterThan(0);
    }
    // The saver plan is still the cheapest of the three
    const totals = result.plans.map((p) => p.totalPaise);
    expect(Math.min(...totals)).toBe(result.plans[0].totalPaise);
  });

  it("prefers the cheapest plan that fits when the balanced plan is over budget", () => {
    // Between the saver and balanced totals
    const base = generateTripPlans(arenaEvent, arenaInput());
    const budget = base.plans[0].perPersonPaise + 100; // just above saver, below balanced
    const result = generateTripPlans(arenaEvent, arenaInput({ budgetPerPersonPaise: budget }));
    expect(result.recommendation).toBe("cheapest");
    expect(result.plans.find((p) => p.planType === "cheapest")?.recommended).toBe(true);
    expect(result.plans.find((p) => p.planType === "balanced")?.withinBudget).toBe(false);
  });

  it("filters by travel preference", () => {
    const result = generateTripPlans(arenaEvent, arenaInput({ transportPref: "train" }));
    for (const opt of result.alternatives.transport) expect(opt.mode).toBe("train");
    for (const plan of result.plans) expect(plan.transport.mode).toBe("train");
  });

  it("enforces maximum travel time", () => {
    const result = generateTripPlans(arenaEvent, arenaInput({ maxTravelHours: 30 }));
    for (const opt of result.alternatives.transport) expect(opt.travelHours).toBeLessThanOrEqual(30);
    // The slow sleeper train (31.9h) must be gone
    expect(result.alternatives.transport.some((o) => o.id === "train:sl")).toBe(false);
  });

  it("treats a same-city event as a day trip with no travel or stay cost", () => {
    const result = generateTripPlans(
      arenaEvent,
      arenaInput({
        originCity: "mumbai",
        travelers: 1,
        departDate: "2027-01-30",
        returnDate: "2027-01-30",
        budgetPerPersonPaise: null,
      }),
    );
    const saver = result.plans[0];
    expect(saver.transport.mode).toBe("local");
    expect(saver.transport.totalPaise).toBe(0);
    expect(saver.hotel).toBeNull();
    expect(saver.hotelNights).toBe(0);
    expect(saver.components.some((c) => c.category === "hotel")).toBe(false);
    expect(saver.foodDays).toBe(1);
    expect(sumComponents(saver)).toBe(saver.totalPaise);
  });

  it("rejects invalid input with specific, helpful errors", () => {
    const expectCode = (fn: () => unknown, code: string) => {
      try {
        fn();
        throw new Error("expected EngineError");
      } catch (err) {
        expect(err).toBeInstanceOf(EngineError);
        expect((err as EngineError).code).toBe(code);
      }
    };
    expectCode(() => generateTripPlans(arenaEvent, arenaInput({ departDate: "2027-01-31" })), "DEPART_AFTER_EVENT");
    expectCode(() => generateTripPlans(arenaEvent, arenaInput({ returnDate: "2027-01-29" })), "RETURN_BEFORE_EVENT");
    expectCode(() => generateTripPlans(arenaEvent, arenaInput({ returnDate: "2027-01-27" })), "INVALID_DATES");
    expectCode(() => generateTripPlans(arenaEvent, arenaInput({ originCity: "atlantis" })), "UNKNOWN_ORIGIN");
    expectCode(() => generateTripPlans(arenaEvent, arenaInput({ travelers: 0 })), "INVALID_TRAVELERS");
    expectCode(() => generateTripPlans(arenaEvent, arenaInput({ budgetPerPersonPaise: 0 })), "INVALID_BUDGET");
  });

  it("explains when no transport can arrive in time", () => {
    // A 10:00 event in Delhi cannot be reached from Mumbai on the same morning
    const result = suggestTripDates(summitEvent, "mumbai");
    expect(result.departDate).toBe("2027-03-11");
    try {
      generateTripPlans(summitEvent, {
        eventId: summitEvent.id,
        originCity: "mumbai",
        travelers: 1,
        departDate: "2027-03-13",
        returnDate: "2027-03-14",
        budgetPerPersonPaise: null,
        maxTravelHours: null,
        transportPref: "any",
        hotelPref: "budget",
        foodPref: "mixed",
      });
      throw new Error("expected EngineError");
    } catch (err) {
      expect(err).toBeInstanceOf(EngineError);
      const e = err as EngineError;
      expect(e.code).toBe("NO_TRANSPORT");
      expect(e.message).toMatch(/earlier|works/i);
    }
  });
});

describe("editing components (buildCustomPlan)", () => {
  const result = generateTripPlans(arenaEvent, arenaInput());
  const balanced = result.plans.find((p) => p.planType === "balanced")!;

  it("swapping the hotel recalculates travel/stay totals exactly", () => {
    const otherHotel = result.alternatives.hotels.find((h) => h.id !== balanced.selection.hotelId)!;
    const custom = buildCustomPlan(arenaEvent, result.input, { ...balanced.selection, hotelId: otherHotel.id });
    expect(custom.hotel?.id).toBe(otherHotel.id);
    expect(custom.totalPaise).not.toBe(balanced.totalPaise);
    expect(sumComponents(custom)).toBe(custom.totalPaise);
    expect(custom.hotel?.totalPaise).toBe(
      otherHotel.pricePerNightPaise * (custom.hotel?.nights ?? 0) * (custom.hotel?.rooms ?? 0),
    );
    expect(custom.planType).toBe("balanced");
  });

  it("swapping the ticket class recalculates the ticket line", () => {
    const custom = buildCustomPlan(arenaEvent, result.input, { ...balanced.selection, ticketIndex: 2 });
    expect(custom.ticket.name).toBe("Front Pit");
    expect(custom.ticket.totalPaise).toBe(550000 * result.input.travelers);
    expect(sumComponents(custom)).toBe(custom.totalPaise);
  });

  it("swapping to a different travel mode changes travel time and cost together", () => {
    const train = result.alternatives.transport.find((t) => t.mode === "train")!;
    const custom = buildCustomPlan(arenaEvent, result.input, { ...balanced.selection, transportId: train.id });
    expect(custom.transport.mode).toBe("train");
    expect(custom.transport.totalPaise).toBe(train.perPersonRoundTripPaise * result.input.travelers);
    expect(sumComponents(custom)).toBe(custom.totalPaise);
  });

  it("rejects an unknown option", () => {
    expect(() => buildCustomPlan(arenaEvent, result.input, { ...balanced.selection, transportId: "rocket:1" })).toThrowError(
      /not available/i,
    );
  });
});

describe("formatting helpers", () => {
  it("formats Indian rupee grouping without floats", () => {
    expect(formatINR(1745000)).toBe("₹17,450");
    expect(formatINR(12345678900)).toBe("₹12,34,56,789");
    expect(formatINR(-500000)).toBe("−₹5,000");
    expect(formatINR(123456, { decimals: true })).toBe("₹1,234.56");
  });

  it("parses user rupee input into integer paise", () => {
    expect(rupeesToPaise("20000")).toBe(2000000);
    expect(rupeesToPaise("₹1,250.50")).toBe(125050);
    expect(rupeesToPaise("")).toBeNull();
    expect(rupeesToPaise("-5")).toBeNull();
  });
});

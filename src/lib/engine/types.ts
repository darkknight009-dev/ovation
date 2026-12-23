// Shared engine types. Money values are integer paise. No floats for money.

export const SOURCE_TYPES = [
  "verified",
  "live_provider",
  "estimated",
  "demo",
  "user_entered",
  "unavailable",
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export type CostConfidence = "live" | "mixed" | "estimated" | "demo";

export const PLAN_TYPES = ["cheapest", "balanced", "comfortable"] as const;
export type PlanType = (typeof PLAN_TYPES)[number];

export const TRANSPORT_PREFS = ["any", "train", "bus", "flight"] as const;
export type TransportPref = (typeof TRANSPORT_PREFS)[number];

export const HOTEL_PREFS = ["hostel", "budget", "premium"] as const;
export type HotelPref = (typeof HOTEL_PREFS)[number];

export const FOOD_PREFS = ["affordable", "mixed", "premium"] as const;
export type FoodPref = (typeof FOOD_PREFS)[number];

export type TransportMode = "train" | "bus" | "flight" | "local";
export type HotelTier = HotelPref;

export type ComponentCategory =
  | "ticket"
  | "transport"
  | "hotel"
  | "food"
  | "local_transport"
  | "contingency";

export interface TripInput {
  eventId: string;
  originCity: string;
  travelers: number;
  /** YYYY-MM-DD, IST */
  departDate: string;
  /** YYYY-MM-DD, IST */
  returnDate: string;
  budgetPerPersonPaise: number | null;
  maxTravelHours: number | null;
  transportPref: TransportPref;
  hotelPref: HotelPref;
  foodPref: FoodPref;
}

export interface EngineTicketType {
  name: string;
  description?: string;
  pricePaise: number;
  sourceType?: SourceType;
}

/** The slice of an event the engine needs. Pure data, no DB coupling. */
export interface EventContext {
  id: string;
  title: string;
  city: string; // city slug
  venueName: string;
  venueLat: number;
  venueLng: number;
  startsAt: string; // ISO timestamp
  endsAt: string; // ISO timestamp
  ticketTypes: EngineTicketType[];
  ticketSourceType?: SourceType;
}

export interface TransportOption {
  id: string;
  mode: TransportMode;
  serviceName: string;
  operator: string;
  distanceKm: number;
  travelHours: number;
  outDepartAt: string;
  outArriveAt: string;
  retDepartAt: string;
  retArriveAt: string;
  perPersonOneWayPaise: number;
  perPersonRoundTripPaise: number;
  comfort: number; // 0..1
  sourceType: SourceType;
  providerSlug: string;
  offerRef: string;
}

export interface HotelOption {
  id: string;
  city: string;
  slug: string;
  name: string;
  area: string;
  tier: HotelTier;
  pricePerNightPaise: number;
  rating: number; // out of 5
  lat: number;
  lng: number;
  sourceType: SourceType;
  providerSlug: string;
  offerRef: string;
}

export interface PlanComponent {
  category: ComponentCategory;
  label: string;
  detail: string;
  pricePaise: number;
  sourceType: SourceType;
  providerSlug?: string;
  offerRef?: string;
  bookingUrl?: string;
}

export interface BookingLink {
  category: ComponentCategory;
  label: string;
  providerSlug: string;
  offerRef: string;
  url: string;
}

export interface PlanScores {
  total: number;
  cost: number;
  time: number;
  hotel: number;
  quality: number;
  feasibility: number;
  weights: { cost: number; time: number; hotel: number; quality: number; feasibility: number };
}

export interface PlanSelection {
  planType: PlanType;
  transportId: string;
  hotelId: string | null;
  ticketIndex: number;
}

export interface GeneratedPlan {
  planType: PlanType;
  label: string;
  recommended: boolean;
  totalPaise: number;
  perPersonPaise: number;
  withinBudget: boolean | null;
  overBudgetByPaise: number;
  costConfidence: CostConfidence;
  components: PlanComponent[];
  transport: TransportOption & { totalPaise: number };
  hotel: (HotelOption & { distanceKm: number; nights: number; rooms: number; totalPaise: number }) | null;
  ticket: {
    name: string;
    ticketIndex: number;
    unitPricePaise: number;
    count: number;
    totalPaise: number;
    sourceType: SourceType;
  };
  food: {
    preference: FoodPref;
    label: string;
    detail: string;
    ratePerDayPaise: number;
    days: number;
    totalPaise: number;
    sourceType: SourceType;
  };
  localTransport: {
    totalPaise: number;
    detail: string;
    sourceType: SourceType;
  };
  contingency: {
    percent: number;
    totalPaise: number;
    sourceType: SourceType;
  };
  travelHours: number;
  hotelNights: number;
  foodDays: number;
  explanation: string;
  highlights: string[];
  score: PlanScores;
  bookingLinks: BookingLink[];
  selection: PlanSelection;
}

export interface TripResult {
  eventId: string;
  currency: "INR";
  generatedAt: string;
  input: TripInput;
  originCity: string;
  destinationCity: string;
  distanceKm: number;
  plans: GeneratedPlan[];
  alternatives: {
    transport: TransportOption[];
    hotels: HotelOption[];
  };
  recommendation: PlanType | null;
  budgetMessage: string | null;
  notes: string[];
  disclaimer: string;
}

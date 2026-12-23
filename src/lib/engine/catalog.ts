// Development catalog for the planning engine.
// IMPORTANT: Everything here is clearly labelled development / estimated data.
// No value in this file is live provider inventory. Provider adapters (later)
// replace these lookups with approved API responses, normalised to the same types.

import type { FoodPref, HotelOption, HotelPref, HotelTier, SourceType } from "./types";

export interface CityInfo {
  slug: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  airport: string;
  station: string;
  /** Estimated local travel per traveller per day (auto / cab / metro mix). */
  localDayPaise: number;
  /** Estimated one-way airport/station transfer for the group. */
  transferPaise: number;
}

export const CITIES: CityInfo[] = [
  { slug: "chandigarh", name: "Chandigarh", state: "Chandigarh", lat: 30.7333, lng: 76.7794, airport: "Shaheed Bhagat Singh Intl", station: "Chandigarh Jn", localDayPaise: 30000, transferPaise: 40000 },
  { slug: "delhi", name: "Delhi NCR", state: "Delhi", lat: 28.6139, lng: 77.209, airport: "Indira Gandhi Intl", station: "New Delhi", localDayPaise: 35000, transferPaise: 50000 },
  { slug: "mumbai", name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777, airport: "Chhatrapati Shivaji Maharaj Intl", station: "CSMT", localDayPaise: 40000, transferPaise: 55000 },
  { slug: "pune", name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, airport: "Pune Airport", station: "Pune Jn", localDayPaise: 30000, transferPaise: 40000 },
  { slug: "bengaluru", name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946, airport: "Kempegowda Intl", station: "KSR Bengaluru", localDayPaise: 35000, transferPaise: 60000 },
  { slug: "hyderabad", name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867, airport: "Rajiv Gandhi Intl", station: "Secunderabad Jn", localDayPaise: 30000, transferPaise: 55000 },
  { slug: "ahmedabad", name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714, airport: "Sardar Vallabhbhai Patel Intl", station: "Ahmedabad Jn", localDayPaise: 28000, transferPaise: 40000 },
  { slug: "jaipur", name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873, airport: "Jaipur Intl", station: "Jaipur Jn", localDayPaise: 28000, transferPaise: 40000 },
  { slug: "lucknow", name: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lng: 80.9462, airport: "Chaudhary Charan Singh Intl", station: "Lucknow Charbagh", localDayPaise: 26000, transferPaise: 38000 },
  { slug: "kolkata", name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639, airport: "Netaji Subhas Chandra Bose Intl", station: "Howrah Jn", localDayPaise: 32000, transferPaise: 45000 },
  { slug: "chennai", name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, airport: "Chennai Intl", station: "Chennai Central", localDayPaise: 32000, transferPaise: 45000 },
  { slug: "kochi", name: "Kochi", state: "Kerala", lat: 9.9312, lng: 76.2673, airport: "Cochin Intl", station: "Ernakulam Jn", localDayPaise: 30000, transferPaise: 45000 },
  { slug: "indore", name: "Indore", state: "Madhya Pradesh", lat: 22.7196, lng: 75.8577, airport: "Devi Ahilya Bai Holkar", station: "Indore Jn", localDayPaise: 26000, transferPaise: 35000 },
  { slug: "nagpur", name: "Nagpur", state: "Maharashtra", lat: 21.1458, lng: 79.0882, airport: "Dr. Babasaheb Ambedkar Intl", station: "Nagpur Jn", localDayPaise: 25000, transferPaise: 35000 },
  { slug: "goa", name: "Goa", state: "Goa", lat: 15.4909, lng: 73.8278, airport: "Manohar Intl", station: "Madgaon Jn", localDayPaise: 35000, transferPaise: 50000 },
];

const CITY_BY_SLUG: Record<string, CityInfo> = Object.fromEntries(CITIES.map((c) => [c.slug, c]));

export function getCity(slug: string): CityInfo | undefined {
  return CITY_BY_SLUG[slug];
}

export function cityName(slug: string): string {
  return CITY_BY_SLUG[slug]?.name ?? slug;
}

/** Great-circle distance in km. */
export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

// ---------- Stay catalog (development data) ----------

function hotel(
  city: string,
  slug: string,
  name: string,
  area: string,
  tier: HotelTier,
  rupees: number,
  rating: number,
  lat: number,
  lng: number,
): HotelOption {
  const sourceType: SourceType = "estimated";
  return {
    id: `${city}:${slug}`,
    city,
    slug,
    name,
    area,
    tier,
    pricePerNightPaise: rupees * 100,
    rating,
    lat,
    lng,
    sourceType,
    providerSlug: "dev-stay",
    offerRef: `htl:${city}:${slug}`,
  };
}

const HOTEL_CATALOG: Record<string, HotelOption[]> = {
  mumbai: [
    hotel("mumbai", "backstage-hostel-bandra", "Backstage Hostel Bandra", "Bandra West", "hostel", 1400, 4.3, 19.0596, 72.8295),
    hotel("mumbai", "dockyard-hostel-colaba", "Dockyard Hostel Colaba", "Colaba", "hostel", 1250, 4.1, 18.9067, 72.8147),
    hotel("mumbai", "midtown-dadar", "Hotel Midtown Dadar", "Dadar", "budget", 3200, 4.0, 19.0178, 72.8478),
    hotel("mumbai", "regent-residency-andheri", "Regent Residency Andheri", "Andheri East", "budget", 2800, 3.9, 19.1136, 72.8697),
    hotel("mumbai", "harbour-house-bandra", "Harbour House Bandra", "Bandra West", "premium", 8500, 4.6, 19.0509, 72.8405),
    hotel("mumbai", "sea-line-grand", "Sea Line Grand Nariman Point", "Nariman Point", "premium", 10900, 4.7, 18.9256, 72.824),
  ],
  delhi: [
    hotel("delhi", "paharganj-backpackers", "Paharganj Backpackers", "Paharganj", "hostel", 1100, 4.0, 28.6448, 77.2167),
    hotel("delhi", "hauz-khas-haveli", "Hauz Khas Haveli Hostel", "Hauz Khas", "hostel", 1350, 4.2, 28.5494, 77.2001),
    hotel("delhi", "connaught-court", "Hotel Connaught Court", "Connaught Place", "budget", 2900, 4.0, 28.6315, 77.2167),
    hotel("delhi", "south-delhi-residency", "South Delhi Residency", "Saket", "budget", 3100, 4.1, 28.5245, 77.2066),
    hotel("delhi", "lutyens-house", "The Lutyens House", "Lutyens' Delhi", "premium", 9200, 4.7, 28.61, 77.2295),
    hotel("delhi", "aerocity-grand", "Aerocity Grand", "Aerocity", "premium", 11500, 4.6, 28.5527, 77.12),
  ],
  bengaluru: [
    hotel("bengaluru", "cubbon-corner", "Cubbon Corner Hostel", "Sampangi Rama Nagar", "hostel", 1200, 4.2, 12.976, 77.592),
    hotel("bengaluru", "indiranagar-social", "Indiranagar Social Stay", "Indiranagar", "hostel", 1450, 4.3, 12.9784, 77.6408),
    hotel("bengaluru", "mg-road-central", "Hotel MG Road Central", "MG Road", "budget", 3000, 4.0, 12.9757, 77.6044),
    hotel("bengaluru", "jayanagar-comfort", "Jayanagar Comfort Inn", "Jayanagar", "budget", 2600, 3.8, 12.9308, 77.5838),
    hotel("bengaluru", "palace-gate", "The Palace Gate", "Vasanth Nagar", "premium", 8800, 4.6, 12.991, 77.595),
    hotel("bengaluru", "skyline-suites", "Skyline Suites Bengaluru", "Ashok Nagar", "premium", 12000, 4.8, 12.9738, 77.597),
  ],
  pune: [
    hotel("pune", "laxmi-road-hostel", "Laxmi Road Hostel", "Budhwar Peth", "hostel", 1000, 4.0, 18.514, 73.856),
    hotel("pune", "baner-backpackers", "Baner Backpackers", "Baner", "hostel", 1200, 4.1, 18.559, 73.7868),
    hotel("pune", "deccan-residency", "Hotel Deccan Residency", "Deccan", "budget", 2400, 3.9, 18.515, 73.841),
    hotel("pune", "koregaon-park-inn", "Koregaon Park Inn", "Koregaon Park", "budget", 3000, 4.2, 18.5362, 73.8939),
    hotel("pune", "mula-grand", "The Mula Grand", "Shivajinagar", "premium", 7500, 4.5, 18.53, 73.85),
    hotel("pune", "balewadi-suites", "Balewadi Sports Suites", "Balewadi", "premium", 6800, 4.4, 18.603, 73.77),
  ],
  hyderabad: [
    hotel("hyderabad", "charminar-charms", "Charminar Charms Hostel", "Old City", "hostel", 950, 4.0, 17.3616, 78.4747),
    hotel("hyderabad", "gachibowli-backpackers", "Gachibowli Backpackers", "Gachibowli", "hostel", 1200, 4.1, 17.4401, 78.3489),
    hotel("hyderabad", "deccan-arcade", "Hotel Deccan Arcade", "Abids", "budget", 2500, 3.9, 17.395, 78.47),
    hotel("hyderabad", "madhapur-business-inn", "Madhapur Business Inn", "Madhapur", "budget", 2900, 4.0, 17.4483, 78.3915),
    hotel("hyderabad", "banjara-grand", "Banjara Hills Grand", "Banjara Hills", "premium", 8200, 4.6, 17.4126, 78.4391),
    hotel("hyderabad", "hitec-skyline", "HITEC Skyline Hotel", "HITEC City", "premium", 7800, 4.5, 17.4435, 78.3772),
  ],
  chandigarh: [
    hotel("chandigarh", "sector-17-hostel", "Sector 17 Hostel", "Sector 17", "hostel", 900, 4.0, 30.7396, 76.782),
    hotel("chandigarh", "sukhna-lake-stay", "Sukhna Lake Stay", "Sector 1", "hostel", 1100, 4.2, 30.742, 76.812),
    hotel("chandigarh", "rose-garden-hotel", "Hotel Rose Garden", "Sector 35", "budget", 2200, 3.9, 30.748, 76.78),
    hotel("chandigarh", "reflection-residency", "Reflection Residency", "Sector 22", "budget", 2400, 4.0, 30.725, 76.766),
    hotel("chandigarh", "capitol-grand", "The Capitol Grand", "Sector 17", "premium", 6500, 4.5, 30.736, 76.786),
    hotel("chandigarh", "mango-grove-resort", "Mango Grove Resort", "Sector 26", "premium", 7200, 4.6, 30.758, 76.802),
  ],
};

function genericHotels(city: CityInfo): HotelOption[] {
  const rows: Array<[string, string, HotelTier, number, number, number, number]> = [
    [`${city.slug}-central-hostel`, `${city.name} Central Hostel`, "hostel", 1100, 4.0, 0.004, 0.004],
    [`${city.slug}-station-hostel`, `${city.name} Station Backpackers`, "hostel", 950, 4.1, -0.01, -0.006],
    [`${city.slug}-midtown-hotel`, `Midtown Hotel ${city.name}`, "budget", 2600, 3.9, 0.006, -0.004],
    [`${city.slug}-residency`, `${city.name} Residency`, "budget", 3000, 4.1, -0.006, 0.008],
    [`${city.slug}-grand`, `The Grand ${city.name}`, "premium", 7800, 4.5, 0.002, 0.002],
    [`${city.slug}-suites`, `${city.name} Skyline Suites`, "premium", 9200, 4.7, -0.008, -0.002],
  ];
  return rows.map(([slug, name, tier, rupees, rating, dLat, dLng]) =>
    hotel(city.slug, slug, name, "City centre", tier, rupees, rating, city.lat + dLat, city.lng + dLng),
  );
}

export function getHotelsForCity(citySlug: string): HotelOption[] {
  const known = HOTEL_CATALOG[citySlug];
  if (known) return known;
  const city = getCity(citySlug);
  return city ? genericHotels(city) : [];
}

// ---------- Food ----------

export interface FoodRate {
  label: string;
  detail: string;
  perDayPaise: number;
}

export const FOOD_RATES: Record<FoodPref, FoodRate> = {
  affordable: {
    label: "Affordable",
    detail: "Local cafes, street food and thalis",
    perDayPaise: 50000,
  },
  mixed: {
    label: "Mixed",
    detail: "Casual dining plus local spots",
    perDayPaise: 95000,
  },
  premium: {
    label: "Premium",
    detail: "Good restaurants and hotel breakfasts",
    perDayPaise: 180000,
  },
};

export const HOTEL_TIER_LABELS: Record<HotelPref, string> = {
  hostel: "Hostel",
  budget: "Budget hotel",
  premium: "Premium",
};

// ---------- Providers (development, clearly labelled) ----------

export interface DevProvider {
  slug: string;
  name: string;
  category: string;
  isDevelopment: boolean;
  homepageUrl: string | null;
}

export const DEVELOPMENT_PROVIDERS: DevProvider[] = [
  { slug: "dev-rail", name: "Demo Rail Network", category: "transport", isDevelopment: true, homepageUrl: null },
  { slug: "dev-road", name: "Demo Roadways", category: "transport", isDevelopment: true, homepageUrl: null },
  { slug: "dev-air", name: "Demo Air", category: "transport", isDevelopment: true, homepageUrl: null },
  { slug: "dev-stay", name: "Demo Stay Network", category: "hotel", isDevelopment: true, homepageUrl: null },
  { slug: "dev-tickets", name: "Demo Ticketing", category: "tickets", isDevelopment: true, homepageUrl: null },
  { slug: "dev-food", name: "Demo Dining Guide", category: "food", isDevelopment: true, homepageUrl: null },
  { slug: "dev-local", name: "Demo Local Mobility", category: "local_transport", isDevelopment: true, homepageUrl: null },
];

export interface ResolvedOffer {
  valid: true;
  offerRef: string;
  providerSlug: string;
  category: "transport" | "hotel" | "tickets" | "food" | "local_transport";
  label: string;
  /** Where the outbound redirect goes. Development providers use an in-app notice page. */
  targetUrl: string;
}

const OFFER_PATTERN = /^(tr|htl|tkt|food|local):[a-z0-9:_-]{1,120}$/i;

/**
 * Resolve an offer reference to a provider and outbound target.
 * Only references that match our own catalog format are accepted, which
 * prevents open-redirect abuse: the redirect URL is never taken from the request.
 */
export function resolveOffer(ref: string): ResolvedOffer | null {
  if (!OFFER_PATTERN.test(ref)) return null;
  const [kind, rest] = ref.split(":");
  const devTarget = `/go/${encodeURIComponent(ref)}`;

  if (kind === "tr") {
    const mode = rest.split(":")[0];
    const map: Record<string, { slug: string; label: string }> = {
      train: { slug: "dev-rail", label: "Train" },
      bus: { slug: "dev-road", label: "Bus" },
      flight: { slug: "dev-air", label: "Flight" },
      local: { slug: "dev-local", label: "Local travel" },
    };
    const hit = map[mode];
    if (!hit) return null;
    return { valid: true, offerRef: ref, providerSlug: hit.slug, category: "transport", label: `${hit.label} option`, targetUrl: devTarget };
  }
  if (kind === "htl") {
    return { valid: true, offerRef: ref, providerSlug: "dev-stay", category: "hotel", label: "Stay option", targetUrl: devTarget };
  }
  if (kind === "tkt") {
    return { valid: true, offerRef: ref, providerSlug: "dev-tickets", category: "tickets", label: "Event ticket", targetUrl: devTarget };
  }
  if (kind === "food") {
    return { valid: true, offerRef: ref, providerSlug: "dev-food", category: "food", label: "Dining guide", targetUrl: devTarget };
  }
  if (kind === "local") {
    return { valid: true, offerRef: ref, providerSlug: "dev-local", category: "local_transport", label: "Local transport", targetUrl: devTarget };
  }
  return null;
}

/** Short, human-readable description of an offer ref, for the /go notice page. */
export function describeOffer(ref: string): string {
  const [kind, a, b] = ref.split(":");
  if (kind === "tr") {
    const names: Record<string, string> = {
      train: "Train",
      bus: "Bus",
      flight: "Flight",
      local: "Local travel (no intercity trip)",
    };
    const classes: Record<string, string> = {
      sl: "Sleeper class",
      "3a": "AC 3-Tier",
      "2a": "AC 2-Tier",
      sleeper: "Non-AC sleeper",
      volvo: "AC Volvo sleeper",
      economy: "Economy flight",
      estimate: "Local estimate",
      city: "Local estimate",
    };
    return `${names[a] ?? "Travel"}${b && classes[b] ? ` — ${classes[b]}` : ""}`;
  }
  if (kind === "htl") return `Stay — ${(b ?? "").replace(/-/g, " ")}`;
  if (kind === "tkt") return "Event ticket";
  if (kind === "food") return "Dining guide";
  if (kind === "local") return "Local transport";
  return "Partner offer";
}

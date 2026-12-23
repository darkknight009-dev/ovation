// Central brand configuration. Change the name, tagline and metadata here
// (or set NEXT_PUBLIC_BRAND_NAME).
export const brand = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "Ovation",
  tagline: "Every event is a journey.",
  promise: "Discover the event. Plan the journey. Compare the complete cost. Experience more.",
  description:
    "Ovation turns events into complete journeys for India. Discover a show, plan travel, stay and food, compare the full cost and book through approved partners.",
  locale: "en-IN",
  currency: "INR",
  supportEmail: "hello@ovation.example",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  launchCities: ["Mumbai", "Delhi NCR", "Bengaluru", "Pune", "Hyderabad", "Chandigarh"],
  nav: [
    { href: "/", label: "Discover" },
    { href: "/events", label: "Events" },
    { href: "/#plan", label: "Plan a trip" },
    { href: "/trips", label: "Saved" },
  ],
} as const;

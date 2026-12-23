// Seed the development database. Idempotent: safe to run more than once.
// All seeded events are clearly marked demo/curated listings — not live inventory.

import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { DEVELOPMENT_PROVIDERS } from "../src/lib/engine/catalog";

const prisma = new PrismaClient();

const PERMISSIONS: Array<[string, string]> = [
  ["events.read", "View events"],
  ["events.create", "Create events"],
  ["events.update", "Edit events"],
  ["events.publish", "Publish or reject events"],
  ["events.delete", "Delete events"],
  ["providers.manage", "Manage providers and integrations"],
  ["users.manage", "Manage users and roles"],
  ["roles.manage", "Manage roles and permissions"],
  ["trip_plans.read", "View saved trip plans"],
  ["trip_plans.manage", "Save and edit own trip plans"],
  ["analytics.read", "View analytics"],
  ["referrals.read", "View booking referrals"],
  ["support.manage", "Manage support tickets"],
  ["system.settings.manage", "Manage system settings and feature flags"],
];

const ROLES: Array<{ name: string; label: string; description: string; permissions: string[] }> = [
  {
    name: "CUSTOMER",
    label: "Customer / Traveller",
    description: "Discovers events, plans trips, saves itineraries.",
    permissions: ["events.read", "trip_plans.manage"],
  },
  {
    name: "ORGANIZER",
    label: "Event Organizer",
    description: "Creates and manages events for their own organisation.",
    permissions: ["events.read", "events.create", "events.update", "analytics.read"],
  },
  {
    name: "PARTNER",
    label: "Travel / Hospitality Partner",
    description: "Manages partner offers and sees their own referral data.",
    permissions: ["events.read", "referrals.read"],
  },
  {
    name: "SUPPORT",
    label: "Customer Support Agent",
    description: "Assists customers with trips and support tickets. No financial or settings access.",
    permissions: ["events.read", "trip_plans.read", "support.manage"],
  },
  {
    name: "OPS_ADMIN",
    label: "Platform Operations Admin",
    description: "Moderates and publishes events, manages providers and content.",
    permissions: [
      "events.read",
      "events.create",
      "events.update",
      "events.publish",
      "events.delete",
      "providers.manage",
      "trip_plans.read",
      "analytics.read",
      "referrals.read",
      "support.manage",
    ],
  },
  {
    name: "SUPER_ADMIN",
    label: "Platform Super Admin",
    description: "Full platform control, including roles, users and system settings.",
    permissions: PERMISSIONS.map(([name]) => name),
  },
];

const DEMO_PASSWORD = "demo1234";

const CATEGORIES: Array<{ slug: string; name: string; description: string }> = [
  { slug: "music", name: "Music", description: "Concerts, arena nights and intimate gigs." },
  { slug: "festival", name: "Festivals", description: "Multi-stage, multi-day music and culture festivals." },
  { slug: "sport", name: "Sport", description: "Stadium nights and live sport worth travelling for." },
  { slug: "comedy", name: "Comedy", description: "Stand-up showcases and late-night sets." },
  { slug: "culture", name: "Culture & Ideas", description: "Dance, theatre, design and ideas." },
];

const VENUES = [
  { slug: "nsci-dome", name: "NSCI Dome, Worli", city: "mumbai", cityName: "Mumbai", state: "Maharashtra", address: "Lala Lajpatrai Marg, Worli, Mumbai 400018", lat: 19.0176, lng: 72.818 },
  { slug: "jio-world-garden", name: "Jio World Garden, BKC", city: "mumbai", cityName: "Mumbai", state: "Maharashtra", address: "Bandra Kurla Complex, Mumbai 400051", lat: 19.0653, lng: 72.8686 },
  { slug: "ncpa", name: "NCPA, Nariman Point", city: "mumbai", cityName: "Mumbai", state: "Maharashtra", address: "NCPA Marg, Nariman Point, Mumbai 400021", lat: 18.9256, lng: 72.8245 },
  { slug: "kamani-auditorium", name: "Kamani Auditorium", city: "delhi", cityName: "Delhi NCR", state: "Delhi", address: "1 Copernicus Marg, New Delhi 110001", lat: 28.6283, lng: 77.232 },
  { slug: "india-habitat-centre", name: "India Habitat Centre", city: "delhi", cityName: "Delhi NCR", state: "Delhi", address: "Lodhi Road, New Delhi 110003", lat: 28.5845, lng: 77.2225 },
  { slug: "chinnaswamy-stadium", name: "M. Chinnaswamy Stadium", city: "bengaluru", cityName: "Bengaluru", state: "Karnataka", address: "MG Road, Bengaluru 560001", lat: 12.9788, lng: 77.5996 },
  { slug: "good-shepherd-auditorium", name: "Good Shepherd Auditorium", city: "bengaluru", cityName: "Bengaluru", state: "Karnataka", address: "Museum Road, Bengaluru 560025", lat: 12.9962, lng: 77.6025 },
  { slug: "mahalaxmi-lawns", name: "Mahalaxmi Lawns", city: "pune", cityName: "Pune", state: "Maharashtra", address: "Karve Nagar, Pune 411052", lat: 18.473, lng: 73.801 },
  { slug: "high-spirits", name: "High Spirits", city: "pune", cityName: "Pune", state: "Maharashtra", address: "Koregaon Park, Pune 411001", lat: 18.5362, lng: 73.8939 },
  { slug: "hicc", name: "HICC, HITEC City", city: "hyderabad", cityName: "Hyderabad", state: "Telangana", address: "Novotel & HICC Complex, Hyderabad 500081", lat: 17.4248, lng: 78.342 },
  { slug: "tagore-theatre", name: "Tagore Theatre", city: "chandigarh", cityName: "Chandigarh", state: "Chandigarh", address: "Sector 18, Chandigarh 160018", lat: 30.743, lng: 76.786 },
];

interface SeedEvent {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  imageUrl: string;
  imageAlt: string;
  isFeatured: boolean;
  status: "PUBLISHED" | "SUBMITTED";
  organizerOrgSlug?: string;
  tickets: Array<{ name: string; description: string; pricePaise: number; availability?: string }>;
}

const EVENTS: SeedEvent[] = [
  {
    slug: "harbour-lights-festival-2027",
    title: "Harbour Lights Festival 2027",
    subtitle: "Two days, three stages, one waterfront",
    description:
      "A two-day waterfront music festival with three stages, late-night sets and a food yard built around the city's best street kitchens. Gates open at 16:00 on both days. Bring a light jacket for the sea breeze after midnight. The full artist lineup is announced with your ticket confirmation.",
    category: "festival",
    venue: "jio-world-garden",
    startsAt: "2027-02-13T16:00:00+05:30",
    endsAt: "2027-02-14T23:00:00+05:30",
    imageUrl: "/images/event-harbour-lights.jpg",
    imageAlt: "Festival crowd facing a lit stage at night",
    isFeatured: true,
    status: "PUBLISHED",
    tickets: [
      { name: "Early Bird (2-day)", description: "Limited early-bird weekend pass", pricePaise: 249900 },
      { name: "General Admission (2-day)", description: "Standard weekend pass", pricePaise: 349900 },
      { name: "VIP Deck (2-day)", description: "Raised deck, fast entry and private bar", pricePaise: 799900 },
    ],
  },
  {
    slug: "afterhours-arena-night-mumbai",
    title: "Afterhours Arena Night: Mumbai",
    subtitle: "One night indoors. Sound built for a full arena.",
    description:
      "A single-night arena concert with a full live band, a string section and a light show designed for the dome. Doors open at 18:00 and the main set starts at 19:30. The floor is standing; stands are seated. The show ends by 23:30, in time for late trains and early flights the next morning.",
    category: "music",
    venue: "nsci-dome",
    startsAt: "2027-01-30T19:30:00+05:30",
    endsAt: "2027-01-30T23:30:00+05:30",
    imageUrl: "/images/event-arena-night.jpg",
    imageAlt: "Concert crowd with hands raised under warm stage lights",
    isFeatured: true,
    status: "PUBLISHED",
    tickets: [
      { name: "Stand", description: "Seated stand ticket", pricePaise: 150000 },
      { name: "Floor", description: "Standing floor ticket", pricePaise: 300000 },
      { name: "Front Pit", description: "Closest zone to the stage", pricePaise: 550000 },
    ],
  },
  {
    slug: "punchline-open-delhi",
    title: "The Punchline Open — Stand-up Night",
    subtitle: "Six comics. Five minutes each. One headliner.",
    description:
      "An open-mic style stand-up night with six new comics followed by a full headliner set. Doors at 19:30, show starts at 20:00 sharp. No late entry while the headliner is on. Nearest metro: Mandi House.",
    category: "comedy",
    venue: "kamani-auditorium",
    startsAt: "2027-01-23T20:00:00+05:30",
    endsAt: "2027-01-23T22:00:00+05:30",
    imageUrl: "/images/event-punchline.jpg",
    imageAlt: "Microphone on stage in warm spotlights",
    isFeatured: false,
    status: "PUBLISHED",
    tickets: [
      { name: "Balcony", description: "Upper balcony seating", pricePaise: 79900 },
      { name: "Stalls", description: "Ground floor seating", pricePaise: 149900 },
    ],
  },
  {
    slug: "t20-clash-bengaluru",
    title: "T20 Clash: Bengaluru",
    subtitle: "Floodlights, a full house, and a 19:00 start",
    description:
      "A night T20 fixture under the floodlights with a full house expected. Gates open at 17:00. The match starts at 19:00 and typically finishes around 22:30. Standing terraces are loud; the pavilion is covered and seated.",
    category: "sport",
    venue: "chinnaswamy-stadium",
    startsAt: "2027-02-24T19:00:00+05:30",
    endsAt: "2027-02-24T22:30:00+05:30",
    imageUrl: "/images/event-t20-clash.jpg",
    imageAlt: "Cricket ball resting on green grass",
    isFeatured: true,
    status: "PUBLISHED",
    tickets: [
      { name: "East Stand", description: "Uncovered terrace", pricePaise: 129900 },
      { name: "West Stand", description: "Covered stand", pricePaise: 279900 },
      { name: "Pavilion", description: "Pavilion seating with the best view", pricePaise: 599900 },
    ],
  },
  {
    slug: "indie-wave-festival-pune",
    title: "Indie Wave Festival",
    subtitle: "Twelve independent acts across two stages",
    description:
      "An open-air festival for independent bands and singer-songwriters, spread across two stages from afternoon to late evening. Local food stalls and a vinyl market run all day. This is a standing event; carry water and a cap for the afternoon sets.",
    category: "festival",
    venue: "mahalaxmi-lawns",
    startsAt: "2027-03-06T15:00:00+05:30",
    endsAt: "2027-03-06T22:30:00+05:30",
    imageUrl: "/images/event-indie-wave.jpg",
    imageAlt: "Indie band performing live on stage",
    isFeatured: false,
    status: "PUBLISHED",
    tickets: [
      { name: "Phase 1", description: "Early phase ticket", pricePaise: 129900 },
      { name: "Phase 2", description: "Standard ticket", pricePaise: 219900 },
    ],
  },
  {
    slug: "deccan-beats-hyderabad",
    title: "Deccan Beats — Electronic Night",
    subtitle: "One stage. Four selectors. Late finish.",
    description:
      "An electronic music night with four selectors across a single stage. Doors open at 21:00 and the last set ends at 02:00. Entry is 18+ with photo ID. The venue is inside the HITEC City convention complex, a short cab ride from the airport.",
    category: "music",
    venue: "hicc",
    startsAt: "2027-02-05T21:00:00+05:30",
    endsAt: "2027-02-06T02:00:00+05:30",
    imageUrl: "/images/event-deccan-beats.jpg",
    imageAlt: "Concert crowd filming a stage with red and gold lights",
    isFeatured: false,
    status: "PUBLISHED",
    tickets: [
      { name: "General", description: "Standing entry", pricePaise: 100000 },
      { name: "VIP", description: "Raised lounge access", pricePaise: 200000 },
      { name: "Backstage", description: "Backstage lounge and artist area", pricePaise: 400000 },
    ],
  },
  {
    slug: "rock-garden-sessions-chandigarh",
    title: "Rock Garden Sessions — Acoustic Evening",
    subtitle: "An unplugged night in a 200-seat theatre",
    description:
      "An unplugged acoustic evening in a small theatre — two sets, one interval, no support acts. Doors at 18:30, music at 19:00. Seating is allocated at the door. The venue is a five-minute walk from Sector 17 bus stand.",
    category: "music",
    venue: "tagore-theatre",
    startsAt: "2027-02-20T19:00:00+05:30",
    endsAt: "2027-02-20T21:30:00+05:30",
    imageUrl: "/images/event-rock-garden.jpg",
    imageAlt: "Red velvet theatre stage lit from above",
    isFeatured: false,
    status: "PUBLISHED",
    tickets: [
      { name: "Balcony", description: "Upper balcony", pricePaise: 59900 },
      { name: "Stalls", description: "Front stalls", pricePaise: 99900 },
    ],
  },
  {
    slug: "canvas-and-choreo-mumbai",
    title: "Canvas & Choreo — Contemporary Dance Gala",
    subtitle: "Four companies. One evening.",
    description:
      "A gala evening of contemporary dance with four companies performing short works. A short artist conversation follows the final piece. Doors at 18:00, performance at 18:30, ends by 21:00.",
    category: "culture",
    venue: "ncpa",
    startsAt: "2027-01-17T18:30:00+05:30",
    endsAt: "2027-01-17T21:00:00+05:30",
    imageUrl: "/images/event-canvas-choreo.jpg",
    imageAlt: "Dancers silhouetted in front of a red stage curtain",
    isFeatured: false,
    status: "PUBLISHED",
    tickets: [
      { name: "Balcony", description: "Balcony seating", pricePaise: 80000 },
      { name: "Dress Circle", description: "Dress circle seating", pricePaise: 160000 },
      { name: "Premium", description: "Premium orchestra seats", pricePaise: 250000 },
    ],
  },
  {
    slug: "laughing-matter-bengaluru",
    title: "Laughing Matter — Late Night Comedy",
    subtitle: "A late show for people who like it dry",
    description:
      "A late-night stand-up show with two touring comedians and a host. Doors at 20:00, show at 20:30. The bar stays open after the show. 18+ only.",
    category: "comedy",
    venue: "good-shepherd-auditorium",
    startsAt: "2027-01-16T20:30:00+05:30",
    endsAt: "2027-01-16T22:30:00+05:30",
    imageUrl: "/images/event-laughing-matter.jpg",
    imageAlt: "Vintage microphone on a stand with bokeh lights",
    isFeatured: false,
    status: "PUBLISHED",
    tickets: [
      { name: "General", description: "General seating", pricePaise: 69900 },
      { name: "Front Row", description: "First two rows (you have been warned)", pricePaise: 129900 },
    ],
  },
  {
    slug: "design-and-ideas-summit-2027",
    title: "Design & Ideas Summit 2027",
    subtitle: "A full day of talks on cities, products and craft",
    description:
      "A one-day summit with talks and panels on cities, products, mobility and craft. Registration opens at 09:30; the first session starts at 10:00. The day ends at 18:00. The workshop pass includes two afternoon hands-on sessions with limited seats.",
    category: "culture",
    venue: "india-habitat-centre",
    startsAt: "2027-03-13T10:00:00+05:30",
    endsAt: "2027-03-13T18:00:00+05:30",
    imageUrl: "/images/event-design-summit.jpg",
    imageAlt: "Audience watching a presentation on a large screen",
    isFeatured: true,
    status: "PUBLISHED",
    tickets: [
      { name: "Day Pass", description: "All talks and panels", pricePaise: 120000 },
      { name: "Day Pass + Workshops", description: "Talks plus two afternoon workshops", pricePaise: 250000 },
    ],
  },
  {
    slug: "sunset-sessions-rooftop-acoustic",
    title: "Sunset Sessions — Rooftop Acoustic",
    subtitle: "Submitted by the organizer, awaiting moderation",
    description:
      "A rooftop acoustic evening with two singer-songwriters and a small percussive set as the sun goes down. Doors at 18:30, music from 19:00. Limited capacity of 120 people. This listing was submitted by an organizer and is waiting for platform moderation before it goes live.",
    category: "music",
    venue: "high-spirits",
    startsAt: "2027-02-27T19:00:00+05:30",
    endsAt: "2027-02-27T22:00:00+05:30",
    imageUrl: "/images/editorial-singer.jpg",
    imageAlt: "Singer on stage with hand raised in dramatic light",
    isFeatured: false,
    status: "SUBMITTED",
    organizerOrgSlug: "mirrorball-live",
    tickets: [
      { name: "General", description: "Rooftop standing and lounge seating", pricePaise: 69900 },
      { name: "Front Lounge", description: "Reserved front lounge seats", pricePaise: 119900 },
    ],
  },
];

async function main() {
  // Permissions and roles
  for (const [name, label] of PERMISSIONS) {
    await prisma.permission.upsert({ where: { name }, update: { label }, create: { name, label } });
  }
  for (const role of ROLES) {
    const saved = await prisma.role.upsert({
      where: { name: role.name },
      update: { label: role.label, description: role.description },
      create: { name: role.name, label: role.label, description: role.description },
    });
    await prisma.rolePermission.deleteMany({ where: { roleId: saved.id } });
    for (const permName of role.permissions) {
      const perm = await prisma.permission.findUnique({ where: { name: permName } });
      if (!perm) throw new Error(`Missing permission ${permName}`);
      await prisma.rolePermission.create({ data: { roleId: saved.id, permissionId: perm.id } });
    }
  }

  // Feature flags & settings
  for (const flag of [
    { key: "ai_trip_assistant", enabled: false, description: "AI trip assistant (Phase 7)" },
    { key: "live_providers", enabled: false, description: "Live provider inventory (needs approved partner APIs)" },
    { key: "group_planning", enabled: false, description: "Shared group trip planning" },
  ]) {
    await prisma.featureFlag.upsert({ where: { key: flag.key }, update: {}, create: flag });
  }
  await prisma.systemSetting.upsert({
    where: { key: "launch_phase" },
    update: {},
    create: { key: "launch_phase", value: "discovery_and_trip_intelligence" },
  });

  // Providers (development only)
  for (const p of DEVELOPMENT_PROVIDERS) {
    await prisma.provider.upsert({
      where: { slug: p.slug },
      update: { name: p.name, category: p.category, isDevelopment: p.isDevelopment },
      create: { slug: p.slug, name: p.name, category: p.category, isDevelopment: p.isDevelopment, homepageUrl: p.homepageUrl },
    });
  }

  // Organizations
  const organizerOrg = await prisma.organization.upsert({
    where: { slug: "mirrorball-live" },
    update: {},
    create: { name: "Mirrorball Live", slug: "mirrorball-live", type: "ORGANIZER" },
  });
  await prisma.organization.upsert({
    where: { slug: "dev-stay-network" },
    update: {},
    create: { name: "Demo Stay Network", slug: "dev-stay-network", type: "PARTNER" },
  });

  // Demo users (development credentials, documented in README)
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const users: Array<{ email: string; name: string; role: string; homeCity?: string; orgId?: string }> = [
    { email: "traveller@demo.test", name: "Aarav Mehta", role: "CUSTOMER", homeCity: "chandigarh" },
    { email: "organizer@demo.test", name: "Mirrorball Live", role: "ORGANIZER", orgId: organizerOrg.id },
    { email: "partner@demo.test", name: "Demo Stay Network", role: "PARTNER" },
    { email: "support@demo.test", name: "Support Desk", role: "SUPPORT" },
    { email: "ops@demo.test", name: "Ops Admin", role: "OPS_ADMIN" },
    { email: "admin@demo.test", name: "Super Admin", role: "SUPER_ADMIN" },
  ];
  for (const u of users) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, homeCity: u.homeCity ?? null, passwordHash },
      create: { email: u.email, name: u.name, passwordHash, homeCity: u.homeCity ?? null },
    });
    const role = await prisma.role.findUnique({ where: { name: u.role } });
    if (!role) throw new Error(`Missing role ${u.role}`);
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
      update: {},
      create: { userId: user.id, roleId: role.id },
    });
    if (u.orgId) {
      await prisma.organizationMember.upsert({
        where: { organizationId_userId: { organizationId: u.orgId, userId: user.id } },
        update: {},
        create: { organizationId: u.orgId, userId: user.id, role: "OWNER" },
      });
    }
  }

  // Categories and venues
  const categoryBySlug: Record<string, string> = {};
  for (const c of CATEGORIES) {
    const saved = await prisma.eventCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description },
      create: { slug: c.slug, name: c.name, description: c.description },
    });
    categoryBySlug[c.slug] = saved.id;
  }
  const venueBySlug: Record<string, string> = {};
  for (const v of VENUES) {
    const saved = await prisma.venue.upsert({
      where: { slug: v.slug },
      update: { name: v.name, city: v.city, cityName: v.cityName, state: v.state, address: v.address, lat: v.lat, lng: v.lng },
      create: v,
    });
    venueBySlug[v.slug] = saved.id;
  }

  // Events + ticket types
  for (const e of EVENTS) {
    const data = {
      title: e.title,
      subtitle: e.subtitle,
      description: e.description,
      imageUrl: e.imageUrl,
      imageAlt: e.imageAlt,
      categoryId: categoryBySlug[e.category],
      venueId: venueBySlug[e.venue],
      organizerOrgId: e.organizerOrgSlug ? organizerOrg.id : null,
      startsAt: new Date(e.startsAt),
      endsAt: new Date(e.endsAt),
      status: e.status,
      isFeatured: e.isFeatured,
      source: "curated",
      sourceId: `seed:${e.slug}`,
      sourceUrl: null,
      confidence: "demo",
      lastSyncedAt: new Date(),
    };
    const saved = await prisma.event.upsert({
      where: { slug: e.slug },
      update: data,
      create: { slug: e.slug, ...data },
    });
    await prisma.ticketType.deleteMany({ where: { eventId: saved.id } });
    for (let i = 0; i < e.tickets.length; i++) {
      const t = e.tickets[i];
      await prisma.ticketType.create({
        data: {
          eventId: saved.id,
          name: t.name,
          description: t.description,
          pricePaise: t.pricePaise,
          availability: t.availability ?? "available",
          sortOrder: i,
        },
      });
    }
  }

  console.log(`Seeded ${EVENTS.length} events, ${VENUES.length} venues, ${users.length} demo users.`);
  console.log(`Demo login: any address above, password "${DEMO_PASSWORD}".`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

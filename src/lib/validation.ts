// Zod schemas shared by API routes and client forms.
import { z } from "zod";
import { FOOD_PREFS, HOTEL_PREFS, TRANSPORT_PREFS } from "@/lib/engine/types";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200);

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters.").max(200),
  homeCity: z.string().trim().max(40).optional().nullable(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(200),
});

export const tripInputSchema = z.object({
  eventId: z.string().min(1),
  originCity: z.string().min(1).max(40),
  travelers: z.number().int().min(1).max(12),
  departDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  budgetPerPersonPaise: z.number().int().min(1000).max(100_000_000).nullable(),
  maxTravelHours: z.number().min(1).max(48).nullable(),
  transportPref: z.enum(TRANSPORT_PREFS),
  hotelPref: z.enum(HOTEL_PREFS),
  foodPref: z.enum(FOOD_PREFS),
});

// Save request carries only the user's choices; prices are recomputed on the server.
export const saveTripSchema = z.object({
  eventId: z.string().min(1),
  input: tripInputSchema,
  selection: z.object({
    planType: z.enum(["cheapest", "balanced", "comfortable"]),
    transportId: z.string().max(60),
    hotelId: z.string().max(120).nullable(),
    ticketIndex: z.number().int().min(0).max(20),
  }),
});

export const eventTicketsSchema = z
  .array(
    z.object({
      name: z.string().trim().min(1, "Ticket name is required.").max(60),
      description: z.string().trim().max(200).optional().default(""),
      priceRupees: z.number().min(0, "Price cannot be negative.").max(1_000_000),
    }),
  )
  .min(1, "Add at least one ticket type.")
  .max(6, "At most six ticket types.");

export const eventInputSchema = z.object({
  title: z.string().trim().min(3, "Title is too short.").max(140),
  subtitle: z.string().trim().max(160).optional().nullable(),
  description: z.string().trim().min(20, "Write at least 20 characters.").max(5000),
  categorySlug: z.enum(["music", "festival", "sport", "comedy", "culture"]),
  venueId: z.string().min(1, "Choose a venue."),
  startsAt: z.string().min(10), // ISO string with offset
  endsAt: z.string().min(10),
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine((s) => s.startsWith("/images/") || s.startsWith("https://"), "Image must be /images/... or an https URL."),
  imageAlt: z.string().trim().max(200).optional().nullable(),
  isFeatured: z.boolean().optional().default(false),
  /** Admin only: publish immediately instead of submitting for moderation. */
  publish: z.boolean().optional().default(false),
  tickets: eventTicketsSchema,
});

export const moderateSchema = z.object({
  action: z.enum(["publish", "reject", "unpublish", "submit"]),
});

export const analyticsEventSchema = z.object({
  name: z.enum(["event_view", "planner_open", "event_click", "outbound_intent"]),
  path: z.string().max(200).optional(),
  props: z.record(z.string(), z.union([z.string().max(120), z.number(), z.boolean()])).optional(),
});

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

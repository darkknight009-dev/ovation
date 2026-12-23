import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toEventContext } from "@/lib/events";
import { EngineError, generateTripPlans } from "@/lib/engine/plan";
import { firstZodError, tripInputSchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth/session";
import { trackEvent } from "@/lib/analytics";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/v1/trips/generate
 * Deterministic trip plan generation. Anonymous use is allowed.
 */
export async function POST(req: Request) {
  const limit = rateLimit(clientKey(req, "trip-generate"), 60, 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Too many requests. Try again in a moment." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = tripInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
  }
  const input = parsed.data;

  const event = await prisma.event.findFirst({
    where: { id: input.eventId, status: "PUBLISHED" },
    include: { venue: true, ticketTypes: { orderBy: { sortOrder: "asc" } } },
  });
  if (!event) {
    return NextResponse.json({ error: "This event is not available for planning." }, { status: 404 });
  }

  try {
    const result = generateTripPlans(toEventContext(event), input);
    const user = await getCurrentUser();
    await trackEvent("trip_generated", {
      userId: user?.id ?? null,
      path: `/plan/${event.slug}`,
      props: {
        eventId: event.id,
        origin: input.originCity,
        travelers: input.travelers,
        plans: result.plans.length,
        recommended: result.recommendation ?? "none",
        withinBudget: result.recommendation !== null,
      },
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof EngineError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    console.error("trip generate error", err);
    return NextResponse.json({ error: "Could not generate plans. Try again." }, { status: 500 });
  }
}

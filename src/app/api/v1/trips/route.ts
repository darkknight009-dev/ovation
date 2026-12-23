import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toEventContext } from "@/lib/events";
import { buildCustomPlan, EngineError } from "@/lib/engine/plan";
import { firstZodError, saveTripSchema } from "@/lib/validation";
import { getCurrentUser, isSameOriginRequest } from "@/lib/auth/session";
import { trackEvent } from "@/lib/analytics";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/** GET /api/v1/trips — the signed-in user's saved trips. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view saved trips." }, { status: 401 });
  const trips = await prisma.tripPlan.findMany({
    where: { userId: user.id },
    include: { event: { select: { title: true, slug: true, imageUrl: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({
    data: trips.map((t) => ({
      id: t.id,
      event: t.event,
      planType: t.planType,
      label: t.label,
      travelers: t.travelers,
      originCity: t.originCity,
      destinationCity: t.destinationCity,
      departDate: t.departDate,
      returnDate: t.returnDate,
      totalPaise: t.totalPaise,
      perPersonPaise: t.perPersonPaise,
      createdAt: t.createdAt.toISOString(),
    })),
  });
}

/**
 * POST /api/v1/trips — save a trip plan.
 * Only the user's choices are accepted; the server recomputes prices with the same
 * deterministic engine, so saved totals can never be tampered with from the client.
 */
export async function POST(req: Request) {
  if (!(await isSameOriginRequest(req))) {
    return NextResponse.json({ error: "Bad request origin." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to save this trip." }, { status: 401 });

  const limit = rateLimit(clientKey(req, "trip-save"), 30, 10 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ error: "Too many saves. Try again shortly." }, { status: 429 });

  const body = await req.json().catch(() => null);
  const parsed = saveTripSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
  }
  const { eventId, input, selection } = parsed.data;
  if (input.eventId !== eventId) {
    return NextResponse.json({ error: "Event mismatch." }, { status: 400 });
  }

  const event = await prisma.event.findFirst({
    where: { id: eventId, status: "PUBLISHED" },
    include: { venue: true, ticketTypes: { orderBy: { sortOrder: "asc" } } },
  });
  if (!event) return NextResponse.json({ error: "This event is not available." }, { status: 404 });

  try {
    const plan = buildCustomPlan(toEventContext(event), input, selection);
    const saved = await prisma.tripPlan.create({
      data: {
        userId: user.id,
        eventId: event.id,
        originCity: input.originCity,
        destinationCity: event.venue.city,
        planType: plan.planType,
        label: plan.label,
        travelers: input.travelers,
        departDate: input.departDate,
        returnDate: input.returnDate,
        totalPaise: plan.totalPaise,
        perPersonPaise: plan.perPersonPaise,
        currency: "INR",
        inputJson: JSON.stringify(input),
        resultJson: JSON.stringify(plan),
        items: {
          create: plan.components.map((c) => ({
            category: c.category,
            title: c.label,
            detail: c.detail,
            pricePaise: c.pricePaise,
            sourceType: c.sourceType,
            providerSlug: c.providerSlug ?? null,
            offerRef: c.offerRef ?? null,
            bookingUrl: c.bookingUrl ?? null,
          })),
        },
      },
      select: { id: true },
    });
    await trackEvent("trip_saved", { userId: user.id, props: { eventId: event.id, planType: plan.planType } });
    return NextResponse.json({ id: saved.id }, { status: 201 });
  } catch (err) {
    if (err instanceof EngineError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    console.error("trip save error", err);
    return NextResponse.json({ error: "Could not save the trip. Try again." }, { status: 500 });
  }
}

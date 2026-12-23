import { NextResponse } from "next/server";
import { analyticsEventSchema, firstZodError } from "@/lib/validation";
import { getCurrentUser } from "@/lib/auth/session";
import { trackEvent } from "@/lib/analytics";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/** POST /api/v1/analytics/events — lightweight client analytics beacon. */
export async function POST(req: Request) {
  const limit = rateLimit(clientKey(req, "analytics"), 120, 60 * 1000);
  if (!limit.ok) return NextResponse.json({ ok: false }, { status: 429 });

  const body = await req.json().catch(() => null);
  const parsed = analyticsEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
  }
  const user = await getCurrentUser();
  await trackEvent(parsed.data.name, {
    userId: user?.id ?? null,
    path: parsed.data.path ?? null,
    props: parsed.data.props,
  });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { resolveOffer } from "@/lib/engine/catalog";
import { trackEvent } from "@/lib/analytics";

/**
 * GET /r/[ref] — click-through redirect for booking offers.
 * Records the outbound click (provider referral tracking), then redirects.
 * The target URL comes from our own catalog lookup — never from the request —
 * so this cannot be used as an open redirect.
 */
export async function GET(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  let decoded = ref;
  try {
    decoded = decodeURIComponent(ref);
  } catch {
    // keep raw
  }

  const resolved = resolveOffer(decoded);
  if (!resolved) {
    return NextResponse.redirect(new URL("/events", req.url));
  }

  try {
    const provider = await prisma.provider.upsert({
      where: { slug: resolved.providerSlug },
      update: {},
      create: {
        slug: resolved.providerSlug,
        name: resolved.providerSlug,
        category: resolved.category,
        isDevelopment: true,
      },
    });
    const user = await getCurrentUser();
    const url = new URL(req.url);
    const tripParam = url.searchParams.get("trip");
    const tripPlanId = tripParam && /^[a-z0-9]{10,40}$/i.test(tripParam) ? tripParam : null;
    await prisma.providerClick.create({
      data: {
        providerId: provider.id,
        offerRef: decoded,
        category: resolved.category,
        targetUrl: resolved.targetUrl,
        userId: user?.id ?? null,
        tripPlanId,
        path: (req.headers.get("referer") ?? "").slice(0, 300) || null,
        userAgent: (req.headers.get("user-agent") ?? "").slice(0, 300) || null,
      },
    });
    await trackEvent("outbound_click", {
      userId: user?.id ?? null,
      path: `/r/${decoded}`,
      props: { provider: resolved.providerSlug, category: resolved.category },
    });
  } catch (err) {
    console.error("referral click tracking error", err);
  }

  const target = new URL(resolved.targetUrl, req.url);
  return NextResponse.redirect(target, 302);
}

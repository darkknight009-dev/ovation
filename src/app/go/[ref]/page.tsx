import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { describeOffer, DEVELOPMENT_PROVIDERS, resolveOffer } from "@/lib/engine/catalog";
import { brand } from "@/lib/brand";
import { IconExternal } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "Provider notice", robots: { index: false } };

export default async function GoNoticePage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  let decoded = ref;
  try {
    decoded = decodeURIComponent(ref);
  } catch {
    // keep raw
  }
  const resolved = resolveOffer(decoded);
  if (!resolved) notFound();

  const provider = DEVELOPMENT_PROVIDERS.find((p) => p.slug === resolved.providerSlug);
  const label = describeOffer(decoded);

  return (
    <main className="flex min-h-screen flex-col bg-ink text-paper">
      <div className="container-x flex flex-1 flex-col justify-center py-16">
        <p className="eyebrow flex items-center gap-2 text-signal">
          <span className="inline-block h-1.5 w-1.5 bg-signal" aria-hidden="true" />
          Referral recorded · development provider
        </p>
        <h1 className="display-section mt-4 max-w-3xl">
          You were heading to <span className="serif-accent">{label}.</span>
        </h1>
        <div className="mt-6 max-w-xl space-y-4 text-[15px] leading-relaxed text-paper/75">
          <p>
            <strong className="text-paper">{provider?.name ?? "This provider"}</strong> is a development placeholder. No
            live booking inventory is connected yet, so there is no partner booking page to open.
          </p>
          <p>
            Your outbound click was recorded for referral analytics (provider, category and time). In production, this
            point would redirect to the approved partner&apos;s booking page with referral tracking attached.
          </p>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/events" className="btn btn-primary btn-lg">
            Back to events
          </Link>
          <Link href="/trips" className="btn btn-outline-paper btn-lg">
            Saved trips
          </Link>
        </div>
        <p className="mt-10 flex items-center gap-2 text-xs text-paper/45">
          <IconExternal className="h-3.5 w-3.5" /> {brand.name} · development preview · offer ref: {decoded}
        </p>
      </div>
    </main>
  );
}

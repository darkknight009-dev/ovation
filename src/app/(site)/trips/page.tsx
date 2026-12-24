import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requirePageUser } from "@/lib/auth/session";
import { cityName } from "@/lib/engine/catalog";
import { formatDateIST, formatINR } from "@/lib/format";
import { ConfidenceBadge } from "@/components/ui/badges";
import { Reveal } from "@/components/motion/Reveal";
import { ParallaxImage } from "@/components/motion/ParallaxImage";
import { IconArrowRight, IconBookmark } from "@/components/ui/Icons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Saved trips" };

export default async function TripsPage() {
  const user = await requirePageUser("/trips");
  const trips = await prisma.tripPlan.findMany({
    where: { userId: user.id },
    include: { event: { include: { venue: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <>
      <header className="relative isolate overflow-hidden bg-ink text-paper">
        <ParallaxImage
          src="/images/wide-gold.jpg"
          alt=""
          className="absolute inset-0 -z-10"
          sizes="100vw"
          strength={40}
          dim={0.82}
        />
        <div className="container-x relative z-10 pb-10 pt-10 lg:pb-14 lg:pt-14">
          <p className="eyebrow text-signal">Saved trips</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h1 className="display-section text-paper">
              Your <span className="serif-accent">itineraries.</span>
            </h1>
            <Link href="/events" className="btn btn-primary btn-md">
              Plan a new trip <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-4 max-w-xl text-sm text-paper/70">
            Saved plans keep the prices as they were when you saved them. Re-plan any trip to refresh estimates.
          </p>
        </div>
      </header>

      <section className="container-x py-12 lg:py-16">
        {trips.length === 0 ? (
        <div className="mt-10 border border-dashed border-ink/25 px-6 py-16 text-center">
          <IconBookmark className="mx-auto h-8 w-8 text-ink-40" />
          <h2 className="display-title mt-4">No saved trips yet.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-60">
            Pick an event, build a plan, then press “Save this trip” to keep it here with all its line items.
          </p>
          <Link href="/events" className="btn btn-ink btn-md mt-6">
            Find an event to plan
          </Link>
        </div>
      ) : (
        <div className="mt-2 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {trips.map((t, i) => (
            <Reveal key={t.id} delay={Math.min(i, 5) * 0.05} className="h-full">
              <article className="group flex h-full flex-col border border-ink/15 transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-ink/40 hover:shadow-lift">
              <Link href={`/trips/${t.id}`} className="poster-frame block aspect-[16/9]">
                <Image src={t.event.imageUrl} alt={t.event.title} fill sizes="(min-width:1280px) 33vw, (min-width:768px) 50vw, 100vw" className="object-cover" />
                <span className="absolute left-3 top-3 badge border-ink/20 bg-paper text-ink">{t.label}</span>
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <p className="eyebrow text-signal">{formatDateIST(t.event.startsAt)} · {t.event.venue.cityName}</p>
                <h2 className="mt-1.5 font-display text-xl font-semibold leading-tight">
                  <Link href={`/trips/${t.id}`} className="transition-colors hover:text-signal">
                    {t.event.title}
                  </Link>
                </h2>
                <p className="mt-2 text-sm text-ink-60">
                  {cityName(t.originCity)} → {cityName(t.destinationCity)} · {t.travelers} traveller{t.travelers === 1 ? "" : "s"}
                </p>
                <p className="tnum mt-1 text-sm text-ink-60">
                  {formatDateIST(`${t.departDate}T12:00:00+05:30`, { year: false })} →{" "}
                  {formatDateIST(`${t.returnDate}T12:00:00+05:30`, { year: false })}
                </p>
                <div className="mt-4 flex items-end justify-between border-t border-ink/15 pt-4">
                  <div>
                    <p className="tnum font-display text-2xl font-semibold">{formatINR(t.totalPaise)}</p>
                    <p className="tnum text-xs text-ink-60">{formatINR(t.perPersonPaise)} per person</p>
                  </div>
                  <Link href={`/trips/${t.id}`} className="btn btn-ink btn-sm">
                    Open <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <p className="mt-3 text-[11px] text-ink-40">Saved {formatDateIST(t.createdAt.toISOString())}</p>
              </div>
              </article>
            </Reveal>
          ))}
        </div>
        )}
      </section>
    </>
  );
}

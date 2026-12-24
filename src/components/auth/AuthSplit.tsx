import type { ReactNode } from "react";
import { brand } from "@/lib/brand";
import { ParallaxImage } from "@/components/motion/ParallaxImage";

/**
 * Split auth layout: cinematic image panel with editorial copy on the left,
 * the form on the right. On mobile the image becomes a short banner above the form.
 */
export function AuthSplit({
  image,
  imageAlt,
  kicker,
  title,
  points,
  children,
}: {
  image: string;
  imageAlt: string;
  kicker: string;
  title: ReactNode;
  points: string[];
  children: ReactNode;
}) {
  return (
    <section className="grid lg:min-h-[calc(100svh-96px)] lg:grid-cols-[1.02fr_1fr]">
      <div className="relative isolate flex min-h-[240px] flex-col justify-end overflow-hidden bg-ink p-6 text-paper sm:p-10 lg:min-h-0 lg:justify-between xl:p-14">
        <ParallaxImage
          src={image}
          alt={imageAlt}
          className="absolute inset-0 -z-10"
          sizes="(min-width:1024px) 50vw, 100vw"
          strength={36}
          dim={0.66}
          imgClassName="hero-zoom"
        />
        <p className="eyebrow relative z-10 hidden items-center gap-2.5 text-signal lg:flex">
          <span className="inline-block h-1.5 w-1.5 bg-signal" aria-hidden="true" />
          {brand.name} · every event is a journey
        </p>
        <div className="relative z-10 max-w-lg">
          <p className="eyebrow text-paper/70">{kicker}</p>
          <p className="display-title mt-3 text-paper">{title}</p>
          <ul className="mt-5 hidden space-y-2 text-sm text-paper/80 lg:block">
            {points.map((p) => (
              <li key={p} className="flex gap-2.5">
                <span className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rotate-45 bg-signal" aria-hidden="true" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-12 sm:px-8 lg:py-16">{children}</div>
    </section>
  );
}

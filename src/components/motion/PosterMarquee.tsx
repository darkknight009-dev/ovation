import Image from "next/image";
import Link from "next/link";
import { Marquee } from "@/components/motion/Marquee";

export interface MarqueePoster {
  slug: string;
  title: string;
  imageUrl: string;
  imageAlt?: string | null;
}

/**
 * Full-bleed strip of event posters sliding sideways. Each poster is a link into that event's
 * detail page. A colour wash keeps the strip calm next to dark sections.
 */
export function PosterMarquee({
  events,
  duration = 58,
  tone = "dark",
  reverse = false,
  size = "md",
  label = "Event posters",
}: {
  events: MarqueePoster[];
  duration?: number;
  tone?: "dark" | "light";
  reverse?: boolean;
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  if (events.length === 0) return null;
  const height = size === "sm" ? "h-24 sm:h-28" : size === "lg" ? "h-40 sm:h-52" : "h-32 sm:h-40";
  return (
    <Marquee duration={duration} reverse={reverse} label={label} className={tone === "dark" ? "py-4" : "py-4"}>
      {events.map((e) => (
        <Link
          key={e.slug}
          href={`/events/${e.slug}`}
          tabIndex={-1}
          className="group/poster relative mr-3 block shrink-0 overflow-hidden"
          aria-label={e.title}
        >
          <div className={`relative ${height} aspect-[4/5] overflow-hidden bg-paper/10`}>
            <Image
              src={e.imageUrl}
              alt={e.imageAlt ?? e.title}
              fill
              sizes="200px"
              className="object-cover opacity-85 transition-all duration-700 ease-out group-hover/poster:scale-105 group-hover/poster:opacity-100"
            />
          </div>
          <span className="sr-only">{e.title}</span>
        </Link>
      ))}
    </Marquee>
  );
}

import Link from "next/link";
import { brand } from "@/lib/brand";
import { Marquee } from "@/components/motion/Marquee";
import { ParallaxImage } from "@/components/motion/ParallaxImage";
import { IconArrowRight } from "@/components/ui/Icons";

const COLUMNS: Array<{ title: string; links: Array<{ href: string; label: string }> }> = [
  {
    title: "Discover",
    links: [
      { href: "/events", label: "All events" },
      { href: "/events?category=music", label: "Music" },
      { href: "/events?category=festival", label: "Festivals" },
      { href: "/events?category=sport", label: "Sport" },
      { href: "/events?category=comedy", label: "Comedy" },
      { href: "/events?category=culture", label: "Culture & ideas" },
    ],
  },
  {
    title: "Plan",
    links: [
      { href: "/events", label: "Build a trip" },
      { href: "/trips", label: "Saved trips" },
      { href: "/login", label: "Sign in" },
      { href: "/signup", label: "Create an account" },
      { href: "/organizer", label: "Organizer portal" },
      { href: "/admin", label: "Operations & admin" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/legal#about", label: "About the preview" },
      { href: "/legal#partners", label: "Partner with us" },
      { href: "/legal#data", label: "Data & sources" },
      { href: "/legal#privacy", label: "Privacy" },
      { href: "/legal#terms", label: "Terms" },
    ],
  },
];

const PROMISES = [
  "Every event is a journey",
  "Ticket + travel + stay + food",
  "See the full cost before you book",
  "Made for India",
];

export function SiteFooter() {
  return (
    <footer className="no-print relative overflow-hidden bg-ink text-paper">
      <ParallaxImage
        src="/images/wide-confetti.jpg"
        alt=""
        className="absolute inset-0"
        sizes="100vw"
        strength={40}
        dim={0.9}
        imgClassName="opacity-70"
      />

      <div className="relative z-10">
        <div className="border-b border-paper/15 py-4">
          <Marquee duration={46} label={`${brand.name} promise`}>
            {PROMISES.map((t) => (
              <span
                key={t}
                className="mr-8 flex items-center gap-8 font-display text-sm font-semibold uppercase tracking-[0.16em] text-paper/85"
              >
                {t}
                <span className="inline-block h-1.5 w-1.5 rotate-45 bg-signal" aria-hidden="true" />
              </span>
            ))}
          </Marquee>
        </div>

        <div className="container-x pb-10 pt-14">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="eyebrow text-signal">Every event is a journey</p>
              <p className="display-section mt-4 max-w-xl">
                Discover the event. <span className="serif-accent">Plan the whole trip.</span>
              </p>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-paper/70">{brand.promise}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/events" className="btn btn-primary btn-md">
                  Explore events <IconArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/signup" className="btn btn-outline-paper btn-md">
                  Save your trips
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
              {COLUMNS.map((col) => (
                <div key={col.title}>
                  <h2 className="eyebrow text-paper/50">{col.title}</h2>
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {col.links.map((l) => (
                      <li key={l.href + l.label}>
                        <Link href={l.href} className="link-slide text-paper/85 transition-colors hover:text-signal">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <p
            aria-hidden="true"
            className="mt-16 select-none overflow-hidden font-display text-[clamp(2.6rem,13vw,12.5rem)] font-bold uppercase leading-[0.8] tracking-tightest text-paper/95"
          >
            {brand.name}
          </p>

          <div className="mt-10 flex flex-col gap-3 border-t border-paper/15 pt-6 text-xs text-paper/55 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © 2026 {brand.name}. Development preview — events, prices and availability are demo or estimated data unless
              marked live.
            </p>
            <p>Photography: Unsplash · Built for India</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

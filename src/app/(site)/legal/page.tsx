import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "About, data & legal" };

const SECTIONS = [
  { id: "about", label: "About the preview" },
  { id: "data", label: "Data & sources" },
  { id: "partners", label: "Partner with us" },
  { id: "privacy", label: "Privacy" },
  { id: "terms", label: "Terms" },
];

export default function LegalPage() {
  return (
    <section className="container-x py-12 lg:py-16">
      <p className="eyebrow text-signal">Company & legal</p>
      <h1 className="display-section mt-3 max-w-3xl">
        How this <span className="serif-accent">preview</span> works.
      </h1>
      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="badge badge-ink px-3 py-1.5 hover:border-ink hover:text-ink">
            {s.label}
          </a>
        ))}
      </nav>

      <div className="mt-12 max-w-3xl space-y-14">
        <section id="about" className="scroll-mt-28">
          <h2 className="display-title">About the preview</h2>
          <div className="prose-editorial mt-4">
            <p>
              {brand.name} is a development preview of an event-first travel marketplace for India. Every event is
              treated as the start of a journey: discover the event, plan the whole trip, compare the complete cost and
              continue to a booking provider.
            </p>
            <p>
              This build covers the first milestone: event discovery, event details, the complete-trip cost engine,
              saved itineraries, accounts with role-based access, organizer and operations portals, and an installable
              Progressive Web App shell. Live provider inventory, payments and the AI trip assistant are not included
              yet.
            </p>
          </div>
        </section>

        <section id="data" className="scroll-mt-28">
          <h2 className="display-title">Data & sources</h2>
          <div className="prose-editorial mt-4">
            <p>
              All events on this preview are curated demo listings. Ticket prices are sample prices. Transport, stay,
              food and local transport costs come from a deterministic development pricing model — they are labelled
              <strong> Estimated</strong> or <strong>Demo</strong> everywhere they appear.
            </p>
            <p>
              Nothing is shown as a live price unless a real, approved provider returned it. When a live provider is
              connected later, its data will be normalised through a provider adapter and labelled <strong>Live</strong>.
              Development providers always open a notice page instead of a real booking page.
            </p>
            <p>
              Photography is from Unsplash and used under the Unsplash licence.
            </p>
          </div>
        </section>

        <section id="partners" className="scroll-mt-28">
          <h2 className="display-title">Partner with us</h2>
          <div className="prose-editorial mt-4">
            <p>
              We work with ticketing providers, hotels, transport operators and local experience hosts through approved
              agreements and affiliate or API programmes. We do not scrape booking sites or republish inventory without
              permission.
            </p>
            <p>
              Organizers can submit events through the organizer portal for moderation. To discuss a partnership, write
              to <a href={`mailto:${brand.supportEmail}`} className="link-editorial font-medium text-ink">{brand.supportEmail}</a>.
            </p>
          </div>
        </section>

        <section id="privacy" className="scroll-mt-28">
          <h2 className="display-title">Privacy</h2>
          <div className="prose-editorial mt-4">
            <p>
              We store only what the product needs: your name, email, a securely hashed password, your home city and the
              trips you save. Session cookies are HTTP-only and are never stored in the service worker cache.
            </p>
            <p>
              Anonymous planning works without an account. Product analytics are stored as coarse events (event views,
              trip generation, outbound clicks) without third-party trackers in this build. To delete your account data,
              contact us and we will remove it.
            </p>
          </div>
        </section>

        <section id="terms" className="scroll-mt-28">
          <h2 className="display-title">Terms</h2>
          <div className="prose-editorial mt-4">
            <p>
              This is a development preview provided as-is for evaluation. Event details, prices, availability and
              booking links are demo data and must not be relied on for real purchases.
            </p>
            <p>
              When booking through a partner, the partner&apos;s terms, cancellation rules and support policies apply.
            </p>
          </div>
        </section>
      </div>

      <div className="mt-14 border-t border-ink/15 pt-8">
        <Link href="/events" className="btn btn-ink btn-md">
          Back to events
        </Link>
      </div>
    </section>
  );
}

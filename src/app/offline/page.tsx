import Link from "next/link";
import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { IconWifiOff } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col bg-ink text-paper">
      <div className="container-x flex flex-1 flex-col justify-center py-16">
        <p className="eyebrow flex items-center gap-2 text-signal">
          <IconWifiOff className="h-4 w-4" /> You are offline
        </p>
        <h1 className="display-section mt-4 max-w-2xl">
          No connection. <span className="serif-accent">The plan still stands.</span>
        </h1>
        <div className="mt-6 max-w-xl space-y-4 text-[15px] leading-relaxed text-paper/75">
          <p>
            Pages and itineraries you opened before are still available from this device. Live prices and availability
            cannot refresh while you are offline.
          </p>
          <p>Reconnect to search for more events or generate new plans.</p>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/trips" className="btn btn-primary btn-lg">
            Open saved trips
          </Link>
          <Link href="/" className="btn btn-outline-paper btn-lg">
            Home
          </Link>
        </div>
        <p className="mt-10 text-xs text-paper/45">{brand.name} · works offline once installed</p>
      </div>
    </main>
  );
}

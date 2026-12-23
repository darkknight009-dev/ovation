import Link from "next/link";
import type { ReactNode } from "react";
import { brand } from "@/lib/brand";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { PortalNav } from "@/components/portal/PortalNav";

export function PortalShell({
  portal,
  nav,
  user,
  children,
}: {
  portal: string;
  nav: Array<{ href: string; label: string }>;
  user: { name: string; email: string };
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="no-print bg-ink text-paper">
        <div className="container-x flex h-14 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="inline-flex items-center gap-2 font-display text-[15px] font-bold uppercase tracking-tightest">
              <span className="inline-block h-2 w-2 bg-signal" aria-hidden="true" />
              {brand.name}
            </Link>
            <span className="hidden text-paper/30 sm:inline">/</span>
            <span className="eyebrow truncate text-signal">{portal}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link href="/" className="hidden text-xs text-paper/70 transition-colors hover:text-paper sm:inline">
              ← Main site
            </Link>
            <span className="hidden text-xs text-paper/50 md:inline">{user.name}</span>
            <SignOutButton className="btn btn-outline-paper btn-sm" />
          </div>
        </div>
        <div className="border-t border-paper/15">
          <div className="container-x">
            <PortalNav items={nav} />
          </div>
        </div>
      </header>
      <main className="flex-1">
        <div className="container-x py-8 lg:py-10">{children}</div>
      </main>
    </div>
  );
}

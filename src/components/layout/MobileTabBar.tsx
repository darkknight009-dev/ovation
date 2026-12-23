"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBookmark, IconCompass, IconSearch, IconTicket, IconUser } from "@/components/ui/Icons";

export function MobileTabBar({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Discover", icon: IconCompass },
    { href: "/events", label: "Events", icon: IconTicket },
    { href: "/events#search", label: "Search", icon: IconSearch },
    { href: "/trips", label: "Saved", icon: IconBookmark },
    { href: signedIn ? "/account" : "/login", label: signedIn ? "Account" : "Sign in", icon: IconUser },
  ];

  const active = (href: string) => {
    if (href.startsWith("/events#")) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav
      aria-label="App navigation"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-ink/15 bg-paper lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                  isActive ? "text-ink" : "text-ink-40"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="relative">
                  <Icon className="h-[22px] w-[22px]" />
                  {isActive ? (
                    <span className="absolute -top-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-signal" aria-hidden="true" />
                  ) : null}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

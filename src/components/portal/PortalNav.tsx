"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function PortalNav({ items }: { items: Array<{ href: string; label: string }> }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Portal" className="no-scrollbar flex gap-6 overflow-x-auto">
      {items.map((item) => {
        const exact = item.href === "/admin" || item.href === "/organizer";
        const active = exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`whitespace-nowrap border-b-2 py-3 text-sm font-medium transition-colors ${
              active ? "border-signal text-paper" : "border-transparent text-paper/60 hover:text-paper"
            }`}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

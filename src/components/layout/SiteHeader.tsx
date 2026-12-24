"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { IconMenu, IconSearch, IconX } from "@/components/ui/Icons";
import { brand } from "@/lib/brand";

const NAV = [
  { href: "/", label: "Discover" },
  { href: "/events", label: "Events" },
  { href: "/#plan", label: "Plan a trip" },
  { href: "/trips", label: "Saved" },
];

export function SiteHeader({ user }: { user: { name: string } | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={`no-print sticky top-0 z-[60] border-b bg-paper transition-[border-color,box-shadow] duration-300 ${
        scrolled ? "border-ink/25 shadow-[0_10px_30px_-24px_rgba(23,23,23,0.55)]" : "border-ink/15"
      }`}
    >
      <div
        className={`overflow-hidden bg-ink text-paper transition-[height,opacity] duration-300 ease-out ${
          scrolled ? "h-0 opacity-0" : "h-8 opacity-100"
        }`}
      >
        <div className="container-x flex h-8 items-center justify-between gap-4 text-[10px] font-medium uppercase tracking-eyebrow">
          <span className="truncate">Development preview · prices are estimates, not live inventory</span>
          <span className="hidden shrink-0 text-paper/70 md:inline">{brand.launchCities.join(" · ")}</span>
        </div>
      </div>
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`link-slide relative text-sm font-medium transition-colors hover:text-signal ${
                isActive(item.href) ? "text-ink" : "text-ink-60"
              }`}
            >
              {item.label}
              {isActive(item.href) ? (
                <span className="absolute -bottom-[22px] left-0 right-0 h-[2px] bg-signal" aria-hidden="true" />
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/events#search"
            aria-label="Search events"
            className="inline-flex h-10 w-10 items-center justify-center text-ink transition-colors hover:text-signal"
          >
            <IconSearch className="h-5 w-5" />
          </Link>
          {user ? (
            <Link href="/account" className="btn btn-ghost btn-sm hidden sm:inline-flex">
              {user.name.split(" ")[0]}
            </Link>
          ) : (
            <Link href="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex">
              Sign in
            </Link>
          )}
          <Link href="/events" className="btn btn-primary btn-sm hidden sm:inline-flex">
            Plan a trip
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            className="inline-flex h-10 w-10 items-center justify-center text-ink lg:hidden"
          >
            <IconMenu className="h-6 w-6" />
          </button>
        </div>
      </div>

      {open ? (
        <div
          className="page-enter fixed inset-0 z-[80] flex flex-col bg-paper lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="container-x flex h-16 items-center justify-between border-b border-ink/15">
            <Logo onClick={() => setOpen(false)} />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="inline-flex h-10 w-10 items-center justify-center"
            >
              <IconX className="h-6 w-6" />
            </button>
          </div>
          <nav aria-label="Mobile" className="container-x flex flex-1 flex-col justify-between pb-8 pt-6">
            <div className="flex flex-col">
              {NAV.map((item, i) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-baseline gap-4 border-b border-ink/15 py-4 font-display text-3xl font-semibold tracking-tight"
                >
                  <span className="eyebrow w-6 shrink-0 text-signal">0{i + 1}</span>
                  {item.label}
                </Link>
              ))}
              <Link
                href="/events"
                onClick={() => setOpen(false)}
                className="mt-6 btn btn-primary btn-lg"
              >
                Explore events
              </Link>
            </div>
            <div className="mt-8 flex flex-col gap-3 text-sm">
              {user ? (
                <>
                  <Link href="/account" onClick={() => setOpen(false)} className="link-editorial self-start">
                    {user.name} — account
                  </Link>
                  <Link href="/trips" onClick={() => setOpen(false)} className="link-editorial self-start">
                    Saved trips
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/login" onClick={() => setOpen(false)} className="link-editorial self-start">
                    Sign in
                  </Link>
                  <Link href="/signup" onClick={() => setOpen(false)} className="link-editorial self-start">
                    Create an account
                  </Link>
                </>
              )}
              <p className="mt-2 text-xs text-ink-60">
                Development preview — prices are estimates, not live inventory.
              </p>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}

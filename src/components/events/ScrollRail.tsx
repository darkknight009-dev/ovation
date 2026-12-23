"use client";

import { useRef } from "react";
import type { ReactNode } from "react";
import { IconArrowLeft, IconArrowRight } from "@/components/ui/Icons";

/** Horizontal scroll gallery with native scroll-snap (touch) and arrow buttons (desktop). */
export function ScrollRail({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scrollBy = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 680), behavior: "smooth" });
  };
  return (
    <div className="relative">
      <div ref={ref} className="rail" role="region" aria-label={label} tabIndex={0}>
        {children}
      </div>
      <div className="mt-4 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-label="Scroll back"
          className="inline-flex h-10 w-10 items-center justify-center border border-ink/25 transition-colors hover:border-ink hover:bg-ink hover:text-paper"
        >
          <IconArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-label="Scroll forward"
          className="inline-flex h-10 w-10 items-center justify-center border border-ink/25 transition-colors hover:border-ink hover:bg-ink hover:text-paper"
        >
          <IconArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

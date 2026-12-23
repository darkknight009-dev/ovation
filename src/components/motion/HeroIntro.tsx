"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import type { ReactNode } from "react";

/**
 * Cinematic homepage hero entrance (GSAP). Runs once on mount.
 * Elements are visible by default; motion only adds the entrance. Reduced motion = no animation.
 */
export function HeroIntro({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero-line]", { yPercent: 112, duration: 1.05, stagger: 0.09 })
        .from("[data-hero-fade]", { y: 18, opacity: 0, duration: 0.8, stagger: 0.08 }, "-=0.62")
        .from("[data-hero-media]", { clipPath: "inset(100% 0% 0% 0%)", duration: 1.15 }, "-=0.95")
        .from("[data-hero-chip]", { y: 10, opacity: 0, duration: 0.5, stagger: 0.06 }, "-=0.55");
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

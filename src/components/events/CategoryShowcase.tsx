"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { MouseEvent } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { IconArrowUpRight } from "@/components/ui/Icons";

export interface ShowcaseCategory {
  slug: string;
  name: string;
  title: string;
  note: string;
  count: number;
  image: string;
}

/**
 * Editorial category index. On desktop, hovering a row floats a poster preview that follows
 * the pointer. On touch devices rows behave as plain links. Keyboard focus also previews.
 */
export function CategoryShowcase({ categories }: { categories: ShowcaseCategory[] }) {
  const [active, setActive] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 190, damping: 26, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 190, damping: 26, mass: 0.5 });

  function onMove(e: MouseEvent<HTMLDivElement>) {
    if (reduce) return;
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    x.set(e.clientX - rect.left);
    y.set(e.clientY - rect.top);
  }

  const current = active !== null ? categories[active] : null;

  return (
    <div
      ref={wrapRef}
      className="relative mt-10 border-b border-ink/15"
      onMouseMove={onMove}
      onMouseLeave={() => setActive(null)}
    >
      {/* Floating preview (desktop, pointer devices) */}
      <AnimatePresence>
        {current ? (
          <motion.div
            key="preview"
            aria-hidden="true"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute left-0 top-0 z-30 hidden lg:block"
            style={{ x: sx, y: sy }}
          >
            <div className="relative -translate-x-[55%] -translate-y-1/2">
              <div className="relative h-[330px] w-[264px] overflow-hidden border border-paper/20 bg-ink shadow-lift">
                <Image
                  key={current.slug}
                  src={current.image}
                  alt=""
                  fill
                  sizes="264px"
                  className="preview-in object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 border-t border-paper/20 bg-ink px-3 py-2.5 text-paper">
                  <span className="eyebrow text-signal">0{categories.indexOf(current) + 1}</span>
                  <span className="truncate font-display text-sm font-semibold uppercase tracking-tight">
                    {current.title}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {categories.map((c, i) => (
        <Link
          key={c.slug}
          href={`/events?category=${c.slug}`}
          onMouseEnter={() => setActive(i)}
          onFocus={() => setActive(i)}
          onBlur={() => setActive(null)}
          className="group relative grid grid-cols-[36px_1fr_auto] items-center gap-4 border-t border-ink/15 px-2 py-4 transition-colors duration-300 hover:bg-ink hover:text-paper sm:grid-cols-[56px_1fr_1fr_auto] sm:px-4 sm:py-6"
        >
          <span className="num-tag transition-transform duration-500 group-hover:translate-x-1">0{i + 1}</span>
          <span className="font-display text-2xl font-semibold tracking-tight transition-transform duration-500 ease-out group-hover:translate-x-1.5 sm:text-4xl">
            {c.title}
          </span>
          <span className="hidden text-sm text-ink-60 group-hover:text-paper/70 sm:block">
            {c.note} · {c.count} event{c.count === 1 ? "" : "s"}
          </span>
          <IconArrowUpRight className="h-5 w-5 opacity-50 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:opacity-100 sm:h-6 sm:w-6" />
        </Link>
      ))}
    </div>
  );
}

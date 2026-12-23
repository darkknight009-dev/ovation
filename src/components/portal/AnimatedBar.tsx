"use client";

import { motion, useReducedMotion } from "motion/react";

/** Horizontal bar that grows from zero when it scrolls into view. */
export function AnimatedBar({ value, max }: { value: number; max: number }) {
  const reduce = useReducedMotion();
  const width = max > 0 ? Math.max(2, Math.min(100, Math.round((value / max) * 100))) : 0;
  return (
    <div className="h-2 w-full bg-ink-08" aria-hidden="true">
      <motion.div
        className="h-2 origin-left bg-signal"
        initial={reduce ? false : { scaleX: 0 }}
        whileInView={{ scaleX: width / 100 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
        style={{ transformOrigin: "left" }}
      />
    </div>
  );
}

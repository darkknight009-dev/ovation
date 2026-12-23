"use client";

import { motion, useScroll, useSpring } from "motion/react";

/** Thin Signal Red reading-progress line at the very top of the viewport. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 40, mass: 0.35 });
  return (
    <motion.div
      aria-hidden="true"
      className="no-print fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-signal"
      style={{ scaleX }}
    />
  );
}

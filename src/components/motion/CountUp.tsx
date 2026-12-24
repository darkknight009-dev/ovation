"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatINR } from "@/lib/format";

function formatValue(n: number, unit: "number" | "inr"): string {
  if (unit === "inr") return formatINR(Math.round(n));
  return Math.round(n).toLocaleString("en-IN");
}

/**
 * Number that counts up to its value when it scrolls into view.
 * The server markup already contains the final value, so nothing is hidden without JS.
 * Pass `unit="inr"` to count an amount stored in paise.
 */
export function CountUp({
  value,
  unit = "number",
  duration = 1.25,
  className = "",
}: {
  value: number;
  unit?: "number" | "inr";
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-30px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState<number | null>(null);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
  }, [inView, reduce, value, duration]);

  return (
    <span ref={ref} className={`tnum ${className}`}>
      {formatValue(display ?? value, unit)}
    </span>
  );
}

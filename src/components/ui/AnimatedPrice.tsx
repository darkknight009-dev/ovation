"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatINR } from "@/lib/format";

/** Price that counts smoothly to its new value when plans or components change. */
export function AnimatedPrice({ paise, className = "" }: { paise: number; className?: string }) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(paise);
  const prev = useRef(paise);

  useEffect(() => {
    if (reduce) {
      setDisplay(paise);
      prev.current = paise;
      return;
    }
    const controls = animate(prev.current, paise, {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    prev.current = paise;
    return () => controls.stop();
  }, [paise, reduce]);

  return (
    <span className={`tnum ${className}`} aria-label={formatINR(paise)}>
      <span aria-hidden="true">{formatINR(display)}</span>
    </span>
  );
}

"use client";

import Image from "next/image";
import { useRef } from "react";
import type { ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

/**
 * Background/feature image with a scroll parallax drift and optional ink scrim.
 * The wrapper must be positioned by the caller (e.g. `relative aspect-[4/5]` or `absolute inset-0`).
 * Content children render above the scrim. Reduced motion = a still image.
 */
export function ParallaxImage({
  src,
  alt,
  className = "relative",
  imgClassName = "",
  sizes = "100vw",
  priority = false,
  strength = 34,
  dim = 0,
  position = "center",
  children,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  strength?: number;
  dim?: number;
  position?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-strength, strength]);

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <motion.div className="absolute inset-x-0 -inset-y-[18%]" style={reduce ? undefined : { y }}>
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          className={`object-cover ${imgClassName}`}
          style={{ objectPosition: position }}
        />
      </motion.div>
      {dim > 0 ? (
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{ backgroundColor: `rgba(23,23,23,${Math.min(1, Math.max(0, dim))})` }}
        />
      ) : null}
      {children}
    </div>
  );
}

import type { ReactNode } from "react";

/**
 * Infinite horizontal marquee. `children` is one group; the group is rendered twice
 * and the track slides by -50%. Pauses on hover/focus. Stops (and wraps) with reduced motion.
 * Pure CSS — works without JavaScript.
 */
export function Marquee({
  children,
  duration = 44,
  reverse = false,
  pauseOnHover = true,
  masked = true,
  className = "",
  label,
}: {
  children: ReactNode;
  duration?: number;
  reverse?: boolean;
  pauseOnHover?: boolean;
  masked?: boolean;
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={`${masked ? "marquee-mask" : ""} ${pauseOnHover ? "marquee-pause" : ""} overflow-hidden ${className}`}
      role={label ? "group" : undefined}
      aria-label={label}
    >
      <div
        className={`marquee ${reverse ? "marquee-reverse" : ""}`}
        style={{ ["--marquee-duration" as string]: `${duration}s` }}
      >
        {[0, 1].map((copy) => (
          <div
            key={copy}
            className="flex shrink-0 items-center"
            aria-hidden={copy === 1 ? "true" : undefined}
            inert={copy === 1 ? true : undefined}
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}

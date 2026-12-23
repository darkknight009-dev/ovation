import type { ReactNode } from "react";

/** Route-level entrance wrapper used by template.tsx files. Pure CSS, reduced-motion aware. */
export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}

"use client";

import { useEffect, useRef } from "react";
import { trackClient, type ClientAnalyticsEvent } from "@/lib/client-analytics";

/** Records a single analytics event on mount (e.g. event_view, planner_open). */
export function EventViewTracker({
  event,
  slug,
  props,
}: {
  event: ClientAnalyticsEvent;
  slug: string;
  props?: Record<string, string | number | boolean>;
}) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    trackClient(event, { slug, ...props });
  }, [event, slug, props]);
  return null;
}

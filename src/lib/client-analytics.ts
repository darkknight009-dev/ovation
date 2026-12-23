export type ClientAnalyticsEvent = "event_view" | "planner_open" | "event_click" | "outbound_intent";

/** Fire-and-forget analytics beacon. Never blocks UI. */
export function trackClient(
  name: ClientAnalyticsEvent,
  props?: Record<string, string | number | boolean>,
  path?: string,
): void {
  try {
    const body = JSON.stringify({ name, props, path: path ?? window.location.pathname });
    void fetch("/api/v1/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore
  }
}

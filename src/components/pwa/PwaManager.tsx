"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * PWA manager: registers the service worker (production only), shows an update
 * prompt when a new version is waiting, and shows an offline status strip.
 */
export function PwaManager() {
  const [offline, setOffline] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return; // do not cache dev builds

    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!reloading) {
        reloading = true;
        window.location.reload();
      }
    });

    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        setOfflineReady(true);
        if (reg.waiting) setWaiting(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              setWaiting(installing);
            }
          });
        });
      })
      .catch(() => {});

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        navigator.serviceWorker.getRegistration().then((reg) => reg?.update().catch(() => {}));
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const applyUpdate = useCallback(() => {
    waiting?.postMessage({ type: "SKIP_WAITING" });
  }, [waiting]);

  return (
    <>
      {offline ? (
        <div
          role="status"
          className="no-print fixed inset-x-0 top-0 z-[80] flex items-center justify-center gap-2 bg-ink px-4 py-2 text-center text-xs font-medium text-paper"
        >
          <span className="inline-block h-1.5 w-1.5 animate-pulse-dot bg-signal" aria-hidden="true" />
          You are offline. Saved pages and itineraries still open. Live prices cannot refresh.
        </div>
      ) : null}

      {waiting && !dismissed ? (
        <div
          role="status"
          className="no-print fixed bottom-20 left-1/2 z-[80] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 border border-ink bg-paper px-4 py-3 shadow-lift md:bottom-6"
        >
          <span className="text-sm font-medium">
            {offlineReady ? "A new version is ready." : "Update ready."}
          </span>
          <span className="flex items-center gap-1">
            <button type="button" onClick={applyUpdate} className="btn btn-primary btn-sm">
              Update now
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="btn btn-ghost btn-sm px-3"
              aria-label="Dismiss update notice"
            >
              Later
            </button>
          </span>
        </div>
      ) : null}
    </>
  );
}

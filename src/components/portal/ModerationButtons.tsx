"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ModerationButtons({
  eventId,
  status,
  canPublish,
}: {
  eventId: string;
  status: string;
  canPublish: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!canPublish) return null;

  async function act(action: "publish" | "reject" | "unpublish") {
    setBusy(action);
    setError(null);
    try {
      const res = await fetch(`/api/v1/events/${eventId}/moderate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Action failed.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {status !== "PUBLISHED" ? (
        <button
          type="button"
          disabled={!!busy}
          onClick={() => void act("publish")}
          className="btn btn-primary btn-sm"
        >
          {busy === "publish" ? "Publishing…" : "Publish"}
        </button>
      ) : null}
      {status === "SUBMITTED" ? (
        <button type="button" disabled={!!busy} onClick={() => void act("reject")} className="btn btn-outline btn-sm">
          {busy === "reject" ? "Rejecting…" : "Reject"}
        </button>
      ) : null}
      {status === "PUBLISHED" ? (
        <button type="button" disabled={!!busy} onClick={() => void act("unpublish")} className="btn btn-outline btn-sm">
          {busy === "unpublish" ? "Unpublishing…" : "Unpublish"}
        </button>
      ) : null}
      {error ? <span className="text-xs text-err">{error}</span> : null}
    </span>
  );
}

export function DeleteEventButton({ eventId, title }: { eventId: string; title: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    if (!window.confirm(`Delete "${title}" permanently? Saved trips that use it will also be removed.`)) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/events/${eventId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Delete failed.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <button type="button" onClick={() => void onDelete()} disabled={busy} className="btn btn-ghost btn-sm px-2 text-err hover:text-err">
        {busy ? "Deleting…" : "Delete"}
      </button>
      {error ? <span className="text-xs text-err">{error}</span> : null}
    </span>
  );
}

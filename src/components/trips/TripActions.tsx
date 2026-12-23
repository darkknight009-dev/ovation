"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconPrinter } from "@/components/ui/Icons";

export function PrintButton({ className = "btn btn-outline btn-md" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      <IconPrinter className="h-4 w-4" /> Print / save PDF
    </button>
  );
}

export function DeleteTripButton({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!window.confirm("Delete this saved trip? This cannot be undone.")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/trips/${tripId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/trips");
        router.refresh();
      } else {
        window.alert("Could not delete the trip. Try again.");
      }
    } catch {
      window.alert("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={() => void onDelete()} disabled={busy} className="btn btn-ghost btn-md text-err hover:text-err">
      {busy ? "Deleting…" : "Delete trip"}
    </button>
  );
}

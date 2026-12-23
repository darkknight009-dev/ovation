import type { CostConfidence, SourceType } from "@/lib/engine/types";

const CONFIDENCE: Record<CostConfidence, { label: string; cls: string; hint: string }> = {
  live: { label: "Live prices", cls: "badge-ok", hint: "Fetched from a live provider just now." },
  mixed: { label: "Mixed: live + estimates", cls: "badge-warn", hint: "Some parts are live, some are estimates." },
  estimated: { label: "Estimated prices", cls: "badge-ink", hint: "Calculated from our development pricing model, not live inventory." },
  demo: { label: "Demo prices", cls: "badge-ink", hint: "Sample data for a demo listing." },
};

export function ConfidenceBadge({ confidence, className = "" }: { confidence: CostConfidence; className?: string }) {
  const c = CONFIDENCE[confidence];
  return (
    <span className={`badge ${c.cls} ${className}`} title={c.hint}>
      {c.label}
    </span>
  );
}

export const SOURCE_LABELS: Record<SourceType, string> = {
  verified: "Verified",
  live_provider: "Live",
  estimated: "Estimated",
  demo: "Demo",
  user_entered: "Your input",
  unavailable: "Unavailable",
};

export function SourceBadge({ sourceType }: { sourceType: SourceType }) {
  const cls =
    sourceType === "live_provider" || sourceType === "verified"
      ? "badge-ok"
      : sourceType === "unavailable"
        ? "badge-err"
        : "badge-ink";
  return <span className={`badge ${cls}`}>{SOURCE_LABELS[sourceType] ?? sourceType}</span>;
}

export function EventStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PUBLISHED: "badge-ok",
    SUBMITTED: "badge-warn",
    DRAFT: "badge-ink",
    REJECTED: "badge-err",
    ARCHIVED: "badge-ink",
  };
  return <span className={`badge ${map[status] ?? "badge-ink"}`}>{status}</span>;
}

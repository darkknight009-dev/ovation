// Date/time helpers for the engine. All planning dates are IST calendar dates.

export const IST_OFFSET_MS = 330 * 60 * 1000;
export const HOUR_MS = 60 * 60 * 1000;
export const MINUTE_MS = 60 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** IST calendar date (YYYY-MM-DD) of an epoch-ms instant. */
export function istDateStr(ms: number): string {
  const d = new Date(ms + IST_OFFSET_MS);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** Epoch-ms for a wall-clock time in IST on a YYYY-MM-DD date. */
export function istDateTimeMs(dateStr: string, hours: number, minutes: number): number {
  return Date.parse(`${dateStr}T${pad2(hours)}:${pad2(minutes)}:00+05:30`);
}

/** Whole calendar days from a to b (b - a). */
export function diffDays(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

export function isValidDateStr(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const ms = Date.parse(`${s}T00:00:00Z`);
  if (Number.isNaN(ms)) return false;
  return new Date(ms).toISOString().slice(0, 10) === s;
}

export function addDays(dateStr: string, days: number): string {
  const ms = Date.parse(`${dateStr}T00:00:00Z`) + days * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

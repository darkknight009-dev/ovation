// Deterministic formatting helpers. Written manually (not Intl) so server and
// client render identical strings and hydration never mismatches.

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Format integer paise as Indian rupees: 1745000 -> "₹17,450". */
export function formatINR(paise: number, opts: { decimals?: boolean; sign?: boolean } = {}): string {
  const neg = paise < 0;
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const ps = abs % 100;
  let s = String(rupees);
  if (s.length > 3) {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    s = `${rest},${last3}`;
  }
  const decimals = opts.decimals ? `.${String(ps).padStart(2, "0")}` : "";
  const prefix = neg ? "−" : opts.sign ? "+" : "";
  return `${prefix}₹${s}${decimals}`;
}

/** Parse a rupee string/number to integer paise. Returns null for invalid input. */
export function rupeesToPaise(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) return null;
    return Math.round(value * 100);
  }
  const raw = String(value).trim();
  if (raw.startsWith("-")) return null;
  const n = Number(raw.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

export type DateInput = string | number | Date;

function toMs(v: DateInput): number {
  if (v instanceof Date) return v.getTime();
  return typeof v === "number" ? v : Date.parse(v);
}

const IST_OFFSET_MS = 330 * 60 * 1000;

function istParts(ms: number) {
  const d = new Date(ms + IST_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
    hours: d.getUTCHours(),
    minutes: d.getUTCMinutes(),
  };
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/** "2027-01-30" from any ISO timestamp, in IST. */
export function toISTDate(iso: DateInput): string {
  const p = istParts(toMs(iso));
  return `${p.year}-${pad2(p.month + 1)}-${pad2(p.day)}`;
}

/** "19:30" in IST. */
export function toISTClock(iso: DateInput): string {
  const p = istParts(toMs(iso));
  return `${pad2(p.hours)}:${pad2(p.minutes)}`;
}

/** "Sat, 30 Jan 2027" in IST. */
export function formatDateIST(iso: DateInput, opts: { weekday?: boolean; year?: boolean } = {}): string {
  const p = istParts(toMs(iso));
  const date = `${p.day} ${MONTHS[p.month]}${opts.year === false ? "" : ` ${p.year}`}`;
  return opts.weekday ? `${WEEKDAYS[p.weekday]}, ${date}` : date;
}

/** "Sat, 30 Jan · 19:30" */
export function formatDateTimeIST(iso: DateInput, opts: { weekday?: boolean; year?: boolean } = {}): string {
  return `${formatDateIST(iso, opts)} · ${toISTClock(iso)} IST`;
}

/** Compact date range for an event: "30 Jan 2027" or "13–14 Feb 2027". */
export function formatEventRange(startsAt: string, endsAt: string): string {
  const s = istParts(Date.parse(startsAt));
  const e = istParts(Date.parse(endsAt));
  if (s.year === e.year && s.month === e.month && s.day === e.day) {
    return formatDateIST(startsAt);
  }
  if (s.year === e.year && s.month === e.month) {
    return `${s.day}–${e.day} ${MONTHS[s.month]} ${s.year}`;
  }
  if (s.year === e.year) {
    return `${s.day} ${MONTHS[s.month]} – ${e.day} ${MONTHS[e.month]} ${s.year}`;
  }
  return `${formatDateIST(startsAt)} – ${formatDateIST(endsAt)}`;
}

/** "5h 40m" */
export function formatDuration(hours: number): string {
  const totalMin = Math.round(hours * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatMinutes(minutes: number): string {
  return formatDuration(minutes / 60);
}

/** Day/month/weekday/time parts in IST, for date blocks on cards. */
export function dayPartsIST(iso: DateInput): { day: string; month: string; weekday: string; time: string } {
  const p = istParts(toMs(iso));
  return {
    day: String(p.day),
    month: MONTHS[p.month],
    weekday: WEEKDAYS[p.weekday],
    time: `${pad2(p.hours)}:${pad2(p.minutes)}`,
  };
}

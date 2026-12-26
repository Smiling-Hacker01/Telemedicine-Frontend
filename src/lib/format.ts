/**
 * Formatting for money, dates and names. Money arrives from the API as a
 * 2-decimal string; it is only formatted here, never used for arithmetic.
 */

export const DEFAULT_TIME_ZONE = "Asia/Kolkata";

export function formatMoney(
  amount: string | number | null | undefined,
  currency = "INR",
): string {
  if (amount === null || amount === undefined || amount === "") return "—";
  const value = typeof amount === "number" ? amount : Number(amount);
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export type DateStyle =
  "date" | "time" | "datetime" | "weekday" | "day-short" | "month";

const OPTIONS: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  date: { day: "numeric", month: "short", year: "numeric" },
  time: { hour: "numeric", minute: "2-digit" },
  datetime: {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  },
  weekday: { weekday: "long", day: "numeric", month: "long" },
  "day-short": { weekday: "short", day: "numeric", month: "short" },
  month: { month: "short", year: "numeric" },
};

export function formatDate(
  value: string | Date | null | undefined,
  style: DateStyle,
  timeZone: string,
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    ...OPTIONS[style],
    timeZone,
  }).format(date);
}

/** A short zone label such as "IST" or "GMT+1". */
export function zoneLabel(timeZone: string, at: Date = new Date()): string {
  const part = new Intl.DateTimeFormat("en-IN", {
    timeZone,
    timeZoneName: "short",
  })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? timeZone;
}

/** The calendar date (YYYY-MM-DD) of an instant in a time zone. */
export function dayKey(value: string | Date, timeZone: string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The hour (0–23) of an instant in a time zone. */
export function hourIn(value: string | Date, timeZone: string): number {
  const date = typeof value === "string" ? new Date(value) : value;
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return Number(hour);
}

export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

export function fullName(
  person:
    { firstName?: string | null; lastName?: string | null } | null | undefined,
  fallback = "Unnamed",
): string {
  const name = [person?.firstName, person?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return name || fallback;
}

const DR_PREFIX = /^dr\.?\s+/i;

/** "Dr Ananya Iyer", whether or not the stored first name already carries the title. */
export function doctorName(
  doctor:
    { firstName?: string | null; lastName?: string | null } | null | undefined,
): string {
  const name = fullName(doctor, "").replace(DR_PREFIX, "");
  return name ? `Dr ${name}` : "Doctor";
}

/** A doctor's full name as the API sends it ("Dr. Vaidya Sharma" or "Vaidya Sharma"), titled once. */
export function titledDoctor(name: string): string {
  const bare = bareName(name.trim());
  return bare ? `Dr ${bare}` : "Doctor";
}

/** A doctor's name without the title, for initials. */
export function bareName(name: string): string {
  return name.replace(DR_PREFIX, "");
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "2 minutes ago", "in 3 hours". */
export function relativeTime(
  value: string | Date,
  now: Date = new Date(),
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(seconds);
  const rtf = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });
  if (abs < 60) return rtf.format(seconds, "second");
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(seconds / 86400), "day");
  return formatDate(date, "date", DEFAULT_TIME_ZONE);
}

export function humanize(value: string): string {
  const s = value.replace(/[_-]+/g, " ").toLowerCase().trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

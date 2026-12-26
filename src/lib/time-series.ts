import { addDays, dayKey } from "@/lib/format";
/** Calendar buckets the time-series endpoints return. */
export type Interval = "day" | "week" | "month";

export const RANGES = {
  "30d": { label: "30 days", interval: "day" },
  "12w": { label: "12 weeks", interval: "week" },
  "12m": { label: "12 months", interval: "month" },
} as const satisfies Record<string, { label: string; interval: Interval }>;

export type RangeKey = keyof typeof RANGES;

/** The first and last calendar day of a range ending today in `timeZone`. */
export function rangeDates(
  key: RangeKey,
  timeZone: string,
  now: Date = new Date(),
): { from: string; to: string; interval: Interval } {
  const to = dayKey(now, timeZone);
  const { interval } = RANGES[key];
  if (interval === "day") return { from: addDays(to, -29), to, interval };
  if (interval === "week") return { from: addDays(to, -7 * 11), to, interval };
  const [y, m] = to.split("-").map(Number) as [number, number];
  const first = new Date(Date.UTC(y, m - 1 - 11, 1));
  return { from: first.toISOString().slice(0, 10), to, interval };
}

/** A bucket's name on the axis and in the tooltip. Bucket starts are calendar dates. */
export function bucketLabel(
  start: string,
  interval: Interval,
  long = false,
): string {
  const date = new Date(`${start.slice(0, 10)}T12:00:00Z`);
  if (interval === "month")
    return new Intl.DateTimeFormat("en-IN", {
      month: long ? "long" : "short",
      year: long ? "numeric" : "2-digit",
      timeZone: "UTC",
    }).format(date);
  const day = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
  return interval === "week" && long ? `Week of ${day}` : day;
}

/** "₹1.2K", "₹3.4L": compact rupees for an axis. */
export function compactRupees(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * The first and last instant of a calendar day on this device, as ISO
 * strings, for list filters that take date-times. Empty input gives undefined.
 */
export function dayStartIso(date: string | undefined): string | undefined {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  return new Date(`${date}T00:00:00`).toISOString();
}

export function dayEndIso(date: string | undefined): string | undefined {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  return new Date(`${date}T23:59:59.999`).toISOString();
}

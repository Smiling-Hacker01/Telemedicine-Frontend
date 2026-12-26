import { addDays, dayKey } from "@/lib/format";

export const WEEKDAYS = [
  ["MONDAY", "Monday"],
  ["TUESDAY", "Tuesday"],
  ["WEDNESDAY", "Wednesday"],
  ["THURSDAY", "Thursday"],
  ["FRIDAY", "Friday"],
  ["SATURDAY", "Saturday"],
  ["SUNDAY", "Sunday"],
] as const;

export type Weekday = (typeof WEEKDAYS)[number][0];

export const WEEKDAY_LABEL = Object.fromEntries(WEEKDAYS) as Record<
  Weekday,
  string
>;

/** Slot lengths offered (the API allows 15–120 for a day and 15–240 for weekly hours). */
export const DURATIONS = [15, 20, 30, 45, 60, 90, 120] as const;
/** Gaps between slots offered (the API allows 0–60). */
export const BUFFERS = [0, 5, 10, 15, 30] as const;

/** How many days of open times the calendar shows; the worker keeps two weeks open from weekly hours. */
export const CALENDAR_DAYS = 14;

/** "HH:MM" to minutes after midnight; "24:00" is the end of the day. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

export function hourLabel(hour: number): string {
  if (hour === 0 || hour === 24)
    return hour === 0 ? "12 am (midnight)" : "12 am (end of day)";
  if (hour === 12) return "12 pm (noon)";
  return hour < 12 ? `${hour} am` : `${hour - 12} pm`;
}

/**
 * How many slots fit in a window, the way the backend lays them out: one slot
 * of `duration`, then `buffer`, then the next, while a whole slot still fits.
 */
export function slotsThatFit(
  startMinute: number,
  endMinute: number,
  duration: number,
  buffer: number,
): number {
  if (duration <= 0 || endMinute <= startMinute) return 0;
  let count = 0;
  for (let t = startMinute; t + duration <= endMinute; t += duration + buffer)
    count++;
  return count;
}

/**
 * A wall-clock date and time on this device, as an ISO instant. The device's
 * zone is the zone the doctor sees times in, so this is what they mean.
 */
export function deviceInstant(date: string, time: string): string {
  const d = new Date(`${date}T${time}:00`);
  return d.toISOString();
}

/** The calendar days the doctor's calendar shows, starting today in `timeZone`. */
export function calendarDays(
  timeZone: string,
  count = CALENDAR_DAYS,
  now: Date = new Date(),
): string[] {
  const first = dayKey(now, timeZone);
  return Array.from({ length: count }, (_, i) => addDays(first, i));
}

/** Slots grouped by their calendar day in `timeZone`, each day in time order. */
export function slotsByDay<T extends { startTime: string }>(
  slots: T[],
  timeZone: string,
): Map<string, T[]> {
  const days = new Map<string, T[]>();
  for (const s of [...slots].sort((a, b) =>
    a.startTime.localeCompare(b.startTime),
  )) {
    const key = dayKey(s.startTime, timeZone);
    days.set(key, [...(days.get(key) ?? []), s]);
  }
  return days;
}

export interface TemplateSync {
  created: number;
  reactivated: number;
  kept: number;
  skipped: number;
  withdrawn: number;
}

/** One sentence on what applying weekly hours did to the open times. */
export function syncSummary(s: TemplateSync): string {
  const opened = s.created + s.reactivated;
  const parts: string[] = [];
  if (opened) parts.push(`${opened} ${opened === 1 ? "time" : "times"} opened`);
  if (s.withdrawn) parts.push(`${s.withdrawn} closed`);
  if (s.skipped)
    parts.push(
      `${s.skipped} skipped because ${s.skipped === 1 ? "it overlaps" : "they overlap"} other times`,
    );
  return parts.length
    ? `${parts.join(", ")}.`
    : "Your open times already match.";
}

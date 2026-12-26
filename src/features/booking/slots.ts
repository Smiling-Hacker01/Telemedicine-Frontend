import { addDays, dayKey, hourIn } from "@/lib/format";

export interface SlotLike {
  id: string;
  startTime: string;
  endTime: string;
}

export type DayPart = "Morning" | "Afternoon" | "Evening";

export function dayPart(startTime: string, timeZone: string): DayPart {
  const h = hourIn(startTime, timeZone);
  return h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening";
}

/**
 * Groups future slots by calendar day and part of day, in the viewer's zone.
 * Slots that already started are dropped; each day's slots are in time order.
 */
export function groupSlots<T extends SlotLike>(
  slots: T[],
  timeZone: string,
  now: Date = new Date(),
) {
  const days = new Map<string, Map<DayPart, T[]>>();
  const sorted = [...slots]
    .filter((s) => new Date(s.startTime).getTime() > now.getTime())
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  for (const slot of sorted) {
    const key = dayKey(slot.startTime, timeZone);
    const parts = days.get(key) ?? new Map<DayPart, T[]>();
    const part = dayPart(slot.startTime, timeZone);
    parts.set(part, [...(parts.get(part) ?? []), slot]);
    days.set(key, parts);
  }
  return days;
}

/** The calendar days shown in the day strip, starting today in the viewer's zone. */
export function dayRange(
  timeZone: string,
  count: number,
  now: Date = new Date(),
): string[] {
  const first = dayKey(now, timeZone);
  return Array.from({ length: count }, (_, i) => addDays(first, i));
}

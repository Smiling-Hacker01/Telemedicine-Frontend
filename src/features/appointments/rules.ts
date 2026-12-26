import type { Consultation } from "./api";

/** Mirrors the backend's rules (consultations/state-machine.ts) so actions show only when they can work. */
export const RESCHEDULE_MIN_NOTICE_MS = 2 * 60 * 60 * 1000;
export const MAX_RESCHEDULES = 2;

type C = Pick<
  Consultation,
  "status" | "scheduledStartTime" | "scheduledEndTime" | "rescheduleCount"
>;

export function canPatientCancel(c: C): boolean {
  return c.status === "PENDING_PAYMENT" || c.status === "SCHEDULED";
}

export function rescheduleBlock(c: C, now = Date.now()): string | null {
  if (c.status !== "SCHEDULED") return "Only a confirmed booking can be moved.";
  if (c.rescheduleCount >= MAX_RESCHEDULES)
    return `A booking can be moved at most ${MAX_RESCHEDULES} times.`;
  if (new Date(c.scheduledStartTime).getTime() - now < RESCHEDULE_MIN_NOTICE_MS)
    return "Bookings can be moved until 2 hours before the start.";
  return null;
}

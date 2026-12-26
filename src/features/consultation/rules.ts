import type { Consultation } from "./api";

/** Mirrors the backend's open window (consultations/open-window.ts). */
export const JOIN_EARLY_MS = 10 * 60 * 1000;

type C = Pick<
  Consultation,
  "status" | "scheduledStartTime" | "scheduledEndTime"
>;

/** Chat and call are open: in progress, or confirmed and within its booked time (from 10 minutes before). */
export function isRoomOpen(c: C, now = Date.now()): boolean {
  if (c.status === "IN_PROGRESS") return true;
  if (c.status !== "SCHEDULED") return false;
  return (
    now >= new Date(c.scheduledStartTime).getTime() - JOIN_EARLY_MS &&
    now < new Date(c.scheduledEndTime).getTime()
  );
}

export function opensAt(c: C): string {
  return new Date(
    new Date(c.scheduledStartTime).getTime() - JOIN_EARLY_MS,
  ).toISOString();
}

/** Files may be shared from confirmation until the consultation ends. */
export function canShareFiles(c: Pick<Consultation, "status">): boolean {
  return c.status === "SCHEDULED" || c.status === "IN_PROGRESS";
}

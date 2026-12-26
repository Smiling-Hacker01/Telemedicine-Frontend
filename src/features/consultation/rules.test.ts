import { describe, expect, it } from "vitest";
import { canShareFiles, isRoomOpen, opensAt } from "./rules";

const c = (
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" = "SCHEDULED",
) => ({
  status,
  scheduledStartTime: "2026-03-01T10:00:00Z",
  scheduledEndTime: "2026-03-01T10:30:00Z",
});
const at = (iso: string) => Date.parse(iso);

describe("isRoomOpen", () => {
  it("opens 10 minutes before the start and closes at the end", () => {
    expect(isRoomOpen(c(), at("2026-03-01T09:49:59Z"))).toBe(false);
    expect(isRoomOpen(c(), at("2026-03-01T09:50:00Z"))).toBe(true);
    expect(isRoomOpen(c(), at("2026-03-01T10:29:59Z"))).toBe(true);
    expect(isRoomOpen(c(), at("2026-03-01T10:30:00Z"))).toBe(false);
  });
  it("stays open while in progress, even past the booked end", () => {
    expect(isRoomOpen(c("IN_PROGRESS"), at("2026-03-01T11:00:00Z"))).toBe(true);
  });
  it("is closed for finished or cancelled consultations", () => {
    expect(isRoomOpen(c("COMPLETED"), at("2026-03-01T10:05:00Z"))).toBe(false);
    expect(isRoomOpen(c("CANCELLED"), at("2026-03-01T10:05:00Z"))).toBe(false);
  });
  it("is closed a day early (the doctor can't start early)", () => {
    expect(isRoomOpen(c(), at("2026-02-28T10:00:00Z"))).toBe(false);
  });
});

describe("opensAt and canShareFiles", () => {
  it("reports when the room opens", () =>
    expect(opensAt(c())).toBe("2026-03-01T09:50:00.000Z"));
  it("allows files only while the consultation is live or upcoming", () => {
    expect(canShareFiles({ status: "SCHEDULED" })).toBe(true);
    expect(canShareFiles({ status: "IN_PROGRESS" })).toBe(true);
    expect(canShareFiles({ status: "COMPLETED" })).toBe(false);
  });
});

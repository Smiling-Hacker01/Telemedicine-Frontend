import { describe, expect, it } from "vitest";
import { canPatientCancel, rescheduleBlock } from "./rules";

const now = Date.parse("2026-03-01T10:00:00Z");
const booking = (
  over: Partial<Parameters<typeof rescheduleBlock>[0]> = {},
) => ({
  status: "SCHEDULED" as const,
  scheduledStartTime: "2026-03-02T10:00:00Z",
  scheduledEndTime: "2026-03-02T10:30:00Z",
  rescheduleCount: 0,
  ...over,
});

describe("canPatientCancel", () => {
  it("allows cancelling before the consultation starts", () => {
    expect(canPatientCancel(booking())).toBe(true);
    expect(canPatientCancel(booking({ status: "PENDING_PAYMENT" }))).toBe(true);
  });
  it.each(["IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"] as const)(
    "refuses when %s",
    (status) => {
      expect(canPatientCancel(booking({ status }))).toBe(false);
    },
  );
});

describe("rescheduleBlock", () => {
  it("allows moving a confirmed booking with notice and moves left", () => {
    expect(rescheduleBlock(booking(), now)).toBeNull();
  });
  it("explains why a booking can't be moved", () => {
    expect(
      rescheduleBlock(booking({ status: "PENDING_PAYMENT" }), now),
    ).toMatch(/confirmed/);
    expect(rescheduleBlock(booking({ rescheduleCount: 2 }), now)).toMatch(
      /at most 2 times/,
    );
    expect(
      rescheduleBlock(
        booking({ scheduledStartTime: "2026-03-01T11:59:00Z" }),
        now,
      ),
    ).toMatch(/2 hours/);
  });
  it("allows exactly two hours' notice", () => {
    expect(
      rescheduleBlock(
        booking({ scheduledStartTime: "2026-03-01T12:00:00Z" }),
        now,
      ),
    ).toBeNull();
  });
});

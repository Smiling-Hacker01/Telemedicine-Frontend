import { describe, expect, it } from "vitest";
import type { Schema } from "@/lib/api";
import { notificationHref } from "./lib";

const n = (type: string, data: unknown = {}) =>
  ({ type, data }) as unknown as Schema<"Notification">;

describe("notificationHref", () => {
  it("links booking notices through the role-aware booking route", () => {
    expect(
      notificationHref(n("BOOKING_CONFIRMED", { consultationId: "c1" })),
    ).toBe("/bookings/c1");
    expect(
      notificationHref(n("CONSULTATION_REMINDER", { consultationId: "c2" })),
    ).toBe("/bookings/c2");
  });
  it("links account notices to their pages", () => {
    expect(notificationHref(n("VERIFICATION_DECISION"))).toBe(
      "/doctor/profile",
    );
    expect(notificationHref(n("PASSWORD_CHANGED"))).toBe("/settings");
  });
  it("has no link when there is nothing to open", () => {
    expect(
      notificationHref(n("PAYMENT_RECEIPT", { consultationId: 5 })),
    ).toBeNull();
    expect(notificationHref(n("BOOKING_CANCELLED", null))).toBeNull();
  });
});

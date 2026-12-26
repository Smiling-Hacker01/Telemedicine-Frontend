import { describe, expect, it } from "vitest";
import {
  bucketLabel,
  compactRupees,
  dayEndIso,
  dayStartIso,
  rangeDates,
} from "./time-series";

describe("rangeDates", () => {
  // 7 pm UTC on 31 Jan is already 1 Feb in India.
  const now = new Date("2026-01-31T19:00:00Z");

  it("ends today in the viewer's zone", () => {
    expect(rangeDates("30d", "Asia/Kolkata", now)).toEqual({
      from: "2026-01-03",
      to: "2026-02-01",
      interval: "day",
    });
    expect(rangeDates("30d", "UTC", now).to).toBe("2026-01-31");
  });

  it("covers 12 weeks and 12 calendar months", () => {
    expect(rangeDates("12w", "Asia/Kolkata", now)).toEqual({
      from: "2025-11-16",
      to: "2026-02-01",
      interval: "week",
    });
    expect(rangeDates("12m", "Asia/Kolkata", now)).toEqual({
      from: "2025-03-01",
      to: "2026-02-01",
      interval: "month",
    });
  });

  it("stays within the API's bucket limits", () => {
    const { from, to } = rangeDates("30d", "UTC", now);
    const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
    expect(days).toBe(30);
  });
});

describe("bucketLabel", () => {
  it("names buckets by their calendar date, not the device zone", () => {
    expect(bucketLabel("2026-03-01", "day")).toBe("1 Mar");
    expect(bucketLabel("2026-03-02", "week", true)).toBe("Week of 2 Mar");
    expect(bucketLabel("2026-03-01T00:00:00.000Z", "month")).toBe("Mar 26");
    expect(bucketLabel("2026-03-01", "month", true)).toBe("March 2026");
  });
});

describe("compactRupees", () => {
  it("abbreviates large amounts", () => {
    expect(compactRupees(0)).toBe("₹0");
    expect(compactRupees(1500)).toBe("₹1.5K");
  });
});

describe("day bounds", () => {
  it("spans the whole local day", () => {
    const start = dayStartIso("2026-05-10");
    const end = dayEndIso("2026-05-10");
    expect(start && end).toBeTruthy();
    expect(Date.parse(end!) - Date.parse(start!)).toBe(86_400_000 - 1);
    expect(new Date(start!).getDate()).toBe(10);
    expect(new Date(start!).getHours()).toBe(0);
  });

  it("ignores empty or malformed input", () => {
    expect(dayStartIso(undefined)).toBeUndefined();
    expect(dayStartIso("")).toBeUndefined();
    expect(dayEndIso("10/05/2026")).toBeUndefined();
  });
});

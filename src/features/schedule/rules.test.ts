import { describe, expect, it } from "vitest";
import {
  calendarDays,
  hourLabel,
  slotsByDay,
  slotsThatFit,
  syncSummary,
  toMinutes,
} from "./rules";

describe("slotsThatFit (the backend's layout)", () => {
  it("lays slots back to back", () =>
    expect(slotsThatFit(600, 780, 30, 0)).toBe(6));
  it("leaves a gap after each slot", () =>
    expect(slotsThatFit(600, 780, 30, 5)).toBe(5));
  it("counts a last slot that ends exactly at the window end", () =>
    expect(slotsThatFit(600, 660, 30, 0)).toBe(2));
  it("never counts a partial slot", () =>
    expect(slotsThatFit(600, 640, 30, 0)).toBe(1));
  it("handles a window to midnight", () =>
    expect(slotsThatFit(toMinutes("22:00"), toMinutes("24:00"), 60, 0)).toBe(
      2,
    ));
  it("returns 0 for empty or reversed windows", () => {
    expect(slotsThatFit(600, 600, 30, 0)).toBe(0);
    expect(slotsThatFit(700, 600, 30, 0)).toBe(0);
    expect(slotsThatFit(600, 620, 30, 0)).toBe(0);
    expect(slotsThatFit(600, 700, 0, 0)).toBe(0);
  });
});

describe("toMinutes and hourLabel", () => {
  it("parses times", () => {
    expect(toMinutes("00:00")).toBe(0);
    expect(toMinutes("09:30")).toBe(570);
    expect(toMinutes("24:00")).toBe(1440);
  });
  it("labels hours plainly", () => {
    expect(hourLabel(0)).toBe("12 am (midnight)");
    expect(hourLabel(9)).toBe("9 am");
    expect(hourLabel(12)).toBe("12 pm (noon)");
    expect(hourLabel(17)).toBe("5 pm");
    expect(hourLabel(24)).toBe("12 am (end of day)");
  });
});

describe("calendarDays and slotsByDay", () => {
  it("lists 14 days from today in the zone", () => {
    const days = calendarDays(
      "Asia/Kolkata",
      undefined,
      new Date("2026-12-31T20:00:00Z"),
    );
    expect(days).toHaveLength(14);
    expect(days[0]).toBe("2027-01-01");
    expect(days[13]).toBe("2027-01-14");
  });
  it("groups slots by local day in time order", () => {
    const map = slotsByDay(
      [
        { startTime: "2026-03-01T12:00:00Z" },
        { startTime: "2026-03-01T04:00:00Z" },
        { startTime: "2026-03-01T19:00:00Z" },
      ],
      "Asia/Kolkata",
    );
    expect([...map.keys()]).toEqual(["2026-03-01", "2026-03-02"]);
    expect(map.get("2026-03-01")?.map((s) => s.startTime)).toEqual([
      "2026-03-01T04:00:00Z",
      "2026-03-01T12:00:00Z",
    ]);
  });
});

describe("syncSummary", () => {
  const none = {
    created: 0,
    reactivated: 0,
    kept: 0,
    skipped: 0,
    withdrawn: 0,
  };
  it("says nothing changed", () =>
    expect(syncSummary({ ...none, kept: 4 })).toBe(
      "Your open times already match.",
    ));
  it("counts opened times, singular and plural", () => {
    expect(syncSummary({ ...none, created: 1 })).toBe("1 time opened.");
    expect(syncSummary({ ...none, created: 8, reactivated: 2 })).toBe(
      "10 times opened.",
    );
  });
  it("mentions closed and skipped times", () => {
    expect(syncSummary({ ...none, created: 3, withdrawn: 2, skipped: 1 })).toBe(
      "3 times opened, 2 closed, 1 skipped because it overlaps other times.",
    );
    expect(syncSummary({ ...none, skipped: 2 })).toBe(
      "2 skipped because they overlap other times.",
    );
  });
});

import { describe, expect, it } from "vitest";
import { dayPart, dayRange, groupSlots } from "./slots";

const slot = (id: string, startTime: string) => ({
  id,
  startTime,
  endTime: startTime,
});
const IST = "Asia/Kolkata";

describe("groupSlots", () => {
  const now = new Date("2026-03-01T03:00:00Z"); // 8:30 am IST

  it("drops slots that already started and groups the rest by day and part of day", () => {
    const groups = groupSlots(
      [
        slot("past", "2026-03-01T02:30:00Z"), // 8 am IST, gone
        slot("eve", "2026-03-01T13:30:00Z"), // 7 pm IST
        slot("morn", "2026-03-01T04:30:00Z"), // 10 am IST
        slot("aft", "2026-03-01T08:30:00Z"), // 2 pm IST
        slot("next", "2026-03-01T19:00:00Z"), // 12:30 am IST on 2 March
      ],
      IST,
      now,
    );
    expect([...groups.keys()]).toEqual(["2026-03-01", "2026-03-02"]);
    const first = groups.get("2026-03-01")!;
    expect(first.get("Morning")?.map((s) => s.id)).toEqual(["morn"]);
    expect(first.get("Afternoon")?.map((s) => s.id)).toEqual(["aft"]);
    expect(first.get("Evening")?.map((s) => s.id)).toEqual(["eve"]);
    expect(
      groups
        .get("2026-03-02")
        ?.get("Morning")
        ?.map((s) => s.id),
    ).toEqual(["next"]);
  });

  it("puts a slot on the viewer's calendar day", () => {
    const s = [slot("a", "2026-03-01T20:00:00Z")];
    expect([...groupSlots(s, IST, now).keys()]).toEqual(["2026-03-02"]);
    expect([...groupSlots(s, "America/New_York", now).keys()]).toEqual([
      "2026-03-01",
    ]);
  });
});

describe("dayPart", () => {
  it.each([
    ["2026-03-01T06:29:00Z", "Morning"], // 11:59 IST
    ["2026-03-01T06:30:00Z", "Afternoon"], // 12:00 IST
    ["2026-03-01T11:29:00Z", "Afternoon"], // 16:59 IST
    ["2026-03-01T11:30:00Z", "Evening"], // 17:00 IST
  ])("%s is %s", (t, part) => expect(dayPart(t, IST)).toBe(part));
});

describe("dayRange", () => {
  it("starts today in the viewer's zone", () => {
    expect(dayRange(IST, 3, new Date("2026-02-28T20:00:00Z"))).toEqual([
      "2026-03-01",
      "2026-03-02",
      "2026-03-03",
    ]);
  });
});

import { describe, expect, it } from "vitest";
import {
  addDays,
  dayKey,
  doctorName,
  formatBytes,
  formatDate,
  formatMoney,
  fullName,
  hourIn,
  humanize,
  relativeTime,
  titledDoctor,
} from "./format";

describe("formatMoney", () => {
  it("shows whole rupees without decimals and keeps paise when present", () => {
    expect(formatMoney("750.00")).toBe("₹750");
    expect(formatMoney("1234.5")).toBe("₹1,234.50");
    expect(formatMoney(150000)).toBe("₹1,50,000");
  });
  it("shows a dash for missing or bad values", () => {
    for (const v of [null, undefined, "", "abc"])
      expect(formatMoney(v)).toBe("—");
  });
});

describe("dates in a time zone", () => {
  const instant = "2026-03-01T20:00:00Z"; // 1:30 am on 2 March in India

  it("finds the calendar day and hour where the viewer is", () => {
    expect(dayKey(instant, "Asia/Kolkata")).toBe("2026-03-02");
    expect(dayKey(instant, "America/New_York")).toBe("2026-03-01");
    expect(hourIn(instant, "Asia/Kolkata")).toBe(1);
  });

  it("formats in the given zone and copes with bad input", () => {
    expect(formatDate(instant, "date", "Asia/Kolkata")).toBe("2 Mar 2026");
    expect(formatDate("not a date", "date", "Asia/Kolkata")).toBe("—");
    expect(formatDate(null, "time", "Asia/Kolkata")).toBe("—");
  });

  it("adds days across months, years and leap days", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("describes time relative to now", () => {
    const now = new Date("2026-01-01T12:00:00Z");
    expect(relativeTime("2026-01-01T11:58:00Z", now)).toBe("2 minutes ago");
    expect(relativeTime("2026-01-01T15:00:00Z", now)).toBe("in 3 hours");
    expect(relativeTime("2025-10-01T12:00:00Z", now)).toBe("1 Oct 2025");
  });
});

describe("names", () => {
  it("joins names and falls back when empty", () => {
    expect(fullName({ firstName: "Rahul", lastName: "Verma" })).toBe(
      "Rahul Verma",
    );
    expect(fullName({ firstName: "", lastName: null })).toBe("Unnamed");
    expect(fullName(null, "Patient")).toBe("Patient");
  });

  it("titles a doctor once, whatever is stored", () => {
    expect(doctorName({ firstName: "Ananya", lastName: "Iyer" })).toBe(
      "Dr Ananya Iyer",
    );
    expect(doctorName({ firstName: "Dr. Vaidya", lastName: "Sharma" })).toBe(
      "Dr Vaidya Sharma",
    );
    expect(doctorName({ firstName: "dr Rajesh", lastName: "Mehta" })).toBe(
      "Dr Rajesh Mehta",
    );
    expect(doctorName(null)).toBe("Doctor");
  });

  it("titles a full name from the API once", () => {
    expect(titledDoctor("Dr. Vaidya Sharma")).toBe("Dr Vaidya Sharma");
    expect(titledDoctor("Meera Kapoor")).toBe("Dr Meera Kapoor");
    expect(titledDoctor("  ")).toBe("Doctor");
  });
});

describe("small formatters", () => {
  it("formats sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
    expect(formatBytes(null)).toBe("—");
  });
  it("humanizes enum values", () => {
    expect(humanize("PENDING_PAYMENT")).toBe("Pending payment");
    expect(humanize("no-show")).toBe("No show");
  });
});

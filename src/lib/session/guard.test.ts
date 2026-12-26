import { describe, expect, it } from "vitest";
import type { AccessClaims, Role } from "./claims";
import { decideRoute, safeReturnTo } from "./guard";

const as = (role: Role, mfaVerified = false): AccessClaims => ({
  userId: "u",
  role,
  mfaVerified,
  expiresAt: Date.now() + 3_600_000,
});

describe("decideRoute", () => {
  it("lets anyone see public pages", () => {
    expect(decideRoute("/", "", null)).toEqual({ kind: "next" });
    expect(decideRoute("/doctors/abc", "", null)).toEqual({ kind: "next" });
  });

  it("sends signed-out visitors of private pages to sign in, keeping where they were going", () => {
    expect(decideRoute("/patient/appointments", "?tab=past", null)).toEqual({
      kind: "sign-in",
      returnTo: "/patient/appointments?tab=past",
    });
    expect(decideRoute("/settings", "", null)).toEqual({
      kind: "sign-in",
      returnTo: "/settings",
    });
  });

  it("does not treat a look-alike prefix as an area", () => {
    expect(decideRoute("/patients-guide", "", null)).toEqual({ kind: "next" });
    expect(decideRoute("/administration", "", as("PATIENT"))).toEqual({
      kind: "next",
    });
  });

  it("sends a user out of another role's area to their own home", () => {
    expect(decideRoute("/doctor/schedule", "", as("PATIENT"))).toEqual({
      kind: "redirect",
      to: "/patient",
    });
    expect(decideRoute("/admin/users", "", as("DOCTOR"))).toEqual({
      kind: "redirect",
      to: "/doctor",
    });
    expect(decideRoute("/patient", "", as("ADMIN", true))).toEqual({
      kind: "redirect",
      to: "/admin",
    });
  });

  it("sends signed-in users away from guest pages, except the two-step step", () => {
    expect(decideRoute("/sign-in", "", as("DOCTOR"))).toEqual({
      kind: "redirect",
      to: "/doctor",
    });
    expect(decideRoute("/sign-up", "", as("PATIENT"))).toEqual({
      kind: "redirect",
      to: "/patient",
    });
    expect(decideRoute("/sign-in/two-step", "", as("ADMIN"))).toEqual({
      kind: "next",
    });
  });

  it("keeps an admin without two-step sign-in on the enrolment page", () => {
    expect(decideRoute("/admin", "", as("ADMIN"))).toEqual({
      kind: "redirect",
      to: "/admin/security",
    });
    expect(decideRoute("/admin/payments", "", as("ADMIN"))).toEqual({
      kind: "redirect",
      to: "/admin/security",
    });
    expect(decideRoute("/admin/security", "", as("ADMIN"))).toEqual({
      kind: "next",
    });
    expect(decideRoute("/settings", "", as("ADMIN"))).toEqual({ kind: "next" });
  });

  it("lets a two-step verified admin in", () => {
    expect(decideRoute("/admin/payments", "", as("ADMIN", true))).toEqual({
      kind: "next",
    });
  });
});

describe("safeReturnTo", () => {
  it.each([
    ["/patient", "/patient"],
    ["/doctors?q=skin", "/doctors?q=skin"],
    [null, "/"],
    ["", "/"],
    ["https://evil.example", "/"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["javascript:alert(1)", "/"],
  ])("%s gives %s", (input, expected) => {
    expect(safeReturnTo(input)).toBe(expected);
  });

  it("uses the given fallback", () =>
    expect(safeReturnTo(undefined, "/admin")).toBe("/admin"));
});

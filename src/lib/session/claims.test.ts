// @vitest-environment node
// Server code: tested without the browser environment.
import { describe, expect, it } from "vitest";
import { fakeToken, inOneHour } from "../../../tests/utils/tokens";
import { needsRefresh, readClaims } from "./claims";

describe("readClaims", () => {
  it("reads the subject, role, MFA flag and expiry", () => {
    const exp = inOneHour();
    expect(
      readClaims(
        fakeToken({ sub: "u1", role: "ADMIN", mfaVerified: true, exp }),
      ),
    ).toEqual({
      userId: "u1",
      role: "ADMIN",
      mfaVerified: true,
      expiresAt: exp * 1000,
    });
  });

  it("accepts userId when sub is missing, and treats a missing MFA flag as false", () => {
    const claims = readClaims(
      fakeToken({ userId: "u2", role: "PATIENT", exp: inOneHour() }),
    );
    expect(claims?.userId).toBe("u2");
    expect(claims?.mfaVerified).toBe(false);
  });

  it.each([
    ["no token", undefined],
    ["empty", ""],
    ["two parts", "a.b"],
    ["garbage payload", "a.!!!.c"],
    ["unknown role", fakeToken({ sub: "u", role: "ROOT", exp: inOneHour() })],
    ["no expiry", fakeToken({ sub: "u", role: "DOCTOR" })],
    ["no subject", fakeToken({ role: "DOCTOR", exp: inOneHour() })],
  ])("returns null for %s", (_, token) => {
    expect(readClaims(token)).toBeNull();
  });
});

describe("needsRefresh", () => {
  const now = 1_000_000;
  const claims = (msLeft: number) => ({
    userId: "u",
    role: "PATIENT" as const,
    mfaVerified: false,
    expiresAt: now + msLeft,
  });

  it("refreshes when there are no claims", () =>
    expect(needsRefresh(null, now)).toBe(true));
  it("refreshes within the margin", () =>
    expect(needsRefresh(claims(30_000), now)).toBe(true));
  it("refreshes exactly at the margin", () =>
    expect(needsRefresh(claims(60_000), now)).toBe(true));
  it("keeps a token with time left", () =>
    expect(needsRefresh(claims(120_000), now)).toBe(false));
  it("honours a zero margin", () =>
    expect(needsRefresh(claims(1), now, 0)).toBe(false));
});

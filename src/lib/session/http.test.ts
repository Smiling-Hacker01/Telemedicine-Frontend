// @vitest-environment node
// Server code: tested without the browser environment.
import { describe, expect, it } from "vitest";
import { isSameOriginWrite, problem } from "./http";

const APP = "http://localhost:3001";
const req = (method: string, headers: Record<string, string> = {}) =>
  new Request(`${APP}/api/session/sign-in`, { method, headers });

describe("isSameOriginWrite", () => {
  it("allows reads from anywhere", () =>
    expect(
      isSameOriginWrite(req("GET", { origin: "https://evil.test" }), APP),
    ).toBe(true));
  it("allows a write from this app", () =>
    expect(isSameOriginWrite(req("POST", { origin: APP }), APP)).toBe(true));
  it("refuses a write from another site", () =>
    expect(
      isSameOriginWrite(req("POST", { origin: "https://evil.test" }), APP),
    ).toBe(false));
  it("refuses a write with a malformed origin", () =>
    expect(isSameOriginWrite(req("POST", { origin: "null" }), APP)).toBe(
      false,
    ));
  it("falls back to Sec-Fetch-Site when there is no Origin", () => {
    expect(
      isSameOriginWrite(req("POST", { "sec-fetch-site": "same-origin" }), APP),
    ).toBe(true);
    expect(
      isSameOriginWrite(req("POST", { "sec-fetch-site": "cross-site" }), APP),
    ).toBe(false);
    expect(isSameOriginWrite(req("DELETE"), APP)).toBe(false);
  });
});

describe("problem", () => {
  it("answers a problem document that is never cached", async () => {
    const res = problem(403, "CROSS_SITE_REQUEST", "No.");
    expect(res.status).toBe(403);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toMatchObject({
      errorCode: "CROSS_SITE_REQUEST",
      detail: "No.",
    });
  });
});

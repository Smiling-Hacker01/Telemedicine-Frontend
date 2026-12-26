// @vitest-environment node
// Server code: tested without the browser environment.
import { afterEach, describe, expect, it, vi } from "vitest";
import { forward, proxyTarget } from "./proxy";

describe("proxyTarget", () => {
  it("forwards API paths", () => {
    expect(proxyTarget(["api", "v1", "doctors", "abc"])).toBe(
      "api/v1/doctors/abc",
    );
  });

  it.each([
    [["api", "v1", "auth", "login"]],
    [["api", "v1", "auth", "refresh-token"]],
    [["api", "v1", "auth", "mfa", "verify"]],
    [["api", "v1", "auth", "change-password"]],
    [["api", "v1", "auth", "logout-all"]],
  ])("refuses token routes: %j", (segments) => {
    expect(proxyTarget(segments)).toBeNull();
  });

  it("allows auth routes that don't handle tokens", () => {
    expect(proxyTarget(["api", "v1", "auth", "me"])).toBe("api/v1/auth/me");
    expect(proxyTarget(["api", "v1", "auth", "mfa", "setup"])).toBe(
      "api/v1/auth/mfa/setup",
    );
  });

  it.each([
    [["api", "v1", "..", "..", "admin"]],
    [["api", "v1", "%2e%2e", "secret"]],
    [["api", "v2", "x"]],
    [["healthz"]],
    [["api", "v1", "a b"]],
    [["api", "v1", "auth", "%6Cogin"]],
  ])("refuses %j", (segments) => {
    expect(proxyTarget(segments)).toBeNull();
  });
});

describe("forward", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("adds the bearer token, passes only allowed headers both ways, and defaults to no-store", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response('{"success":true}', {
          status: 200,
          headers: {
            "content-type": "application/json",
            "set-cookie": "x=1",
            "x-correlation-id": "c1",
          },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const request = new Request(
      "http://app.test/api/backend/api/v1/doctors?page=2",
      {
        headers: {
          cookie: "dt_at=secret",
          accept: "application/json",
          "x-evil": "1",
          "x-forwarded-for": "203.0.113.9",
        },
      },
    );
    const res = await forward(request, ["api", "v1", "doctors"], "tok");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("http://backend.test/api/v1/doctors?page=2");
    const sent = new Headers(init.headers);
    expect(sent.get("authorization")).toBe("Bearer tok");
    expect(sent.get("cookie")).toBeNull();
    expect(sent.get("x-evil")).toBeNull();
    expect(sent.get("x-forwarded-for")).toBe("203.0.113.9");
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(res.headers.get("x-correlation-id")).toBe("c1");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("answers 404 for a refused path without calling the backend", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await forward(
      new Request("http://app.test/x", { method: "POST" }),
      ["api", "v1", "auth", "login"],
      null,
    );
    expect(res.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers 502 when the backend can't be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new TypeError("fetch failed"))),
    );
    const res = await forward(
      new Request("http://app.test/x"),
      ["api", "v1", "doctors"],
      null,
    );
    expect(res.status).toBe(502);
    expect((await res.json()).errorCode).toBe("UPSTREAM_UNAVAILABLE");
  });
});

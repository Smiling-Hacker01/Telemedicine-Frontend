// @vitest-environment node
// Server code: tested without the browser environment.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRefreshFlights, rotateRefreshToken } from "./refresh";

const tokens = { accessToken: "a2", refreshToken: "r2" };
const ok = () =>
  new Response(JSON.stringify({ success: true, data: { tokens } }), {
    status: 200,
  });

describe("rotateRefreshToken", () => {
  beforeEach(() => resetRefreshFlights());
  afterEach(() => vi.unstubAllGlobals());

  it("rotates once for many simultaneous requests with the same token", async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const results = await Promise.all([
      rotateRefreshToken("r1"),
      rotateRefreshToken("r1"),
      rotateRefreshToken("r1"),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    for (const r of results) expect(r).toEqual({ ok: true, tokens });
  });

  it("returns the same pair to a late request that still carries the old token", async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const now = Date.now();
    await rotateRefreshToken("r1", now);
    await rotateRefreshToken("r1", now + 20_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await rotateRefreshToken("r1", now + 31_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("reports a refused token as rejected", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 401 })),
    );
    expect(await rotateRefreshToken("bad")).toEqual({
      ok: false,
      reason: "rejected",
      status: 401,
    });
  });

  it("does not remember a temporary failure", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("down"))
      .mockResolvedValueOnce(ok());
    vi.stubGlobal("fetch", fetchMock);
    expect(await rotateRefreshToken("r1")).toEqual({
      ok: false,
      reason: "unavailable",
      status: 0,
    });
    expect(await rotateRefreshToken("r1")).toEqual({ ok: true, tokens });
  });

  it("shares one rotation between instances through Upstash", async () => {
    // Two copies of the module stand in for two server instances: separate
    // memory, one Redis.
    const redis = new Map<string, string>();
    let backendCalls = 0;
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith("https://redis.test")) {
          const [cmd, key, value, ...rest] = JSON.parse(
            String(init?.body),
          ) as string[];
          let result: unknown = null;
          if (cmd === "GET") result = redis.get(key!) ?? null;
          else if (cmd === "SET") {
            if (rest.includes("NX") && redis.has(key!)) result = null;
            else {
              redis.set(key!, value!);
              result = "OK";
            }
          } else if (cmd === "EVAL") {
            // ["EVAL", script, "1", key, owner]
            const [, , lockKey, owner] = JSON.parse(
              String(init?.body),
            ) as string[];
            if (redis.get(lockKey!) === owner) redis.delete(lockKey!);
            result = 1;
          }
          return new Response(JSON.stringify({ result }));
        }
        backendCalls++;
        await new Promise((r) => setTimeout(r, 30));
        return ok();
      },
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "t");
    try {
      vi.resetModules();
      const env = await import("@/config/server-env");
      env.resetServerEnv();
      const a = await import("./refresh");
      vi.resetModules();
      const b = await import("./refresh");
      const results = await Promise.all([
        a.rotateRefreshToken("r1"),
        b.rotateRefreshToken("r1"),
      ]);
      expect(backendCalls).toBe(1);
      for (const r of results) expect(r).toEqual({ ok: true, tokens });
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });

  it("treats a 5xx as unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 503 })),
    );
    expect(await rotateRefreshToken("r1")).toMatchObject({
      ok: false,
      reason: "unavailable",
    });
  });
});

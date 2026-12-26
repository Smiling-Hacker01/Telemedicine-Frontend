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

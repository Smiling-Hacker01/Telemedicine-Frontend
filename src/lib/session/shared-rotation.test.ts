// @vitest-environment node
// Server code: tested without the browser environment.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetSharedRotationWarning,
  rotateShared,
  upstashStore,
  type RotateResult,
  type SharedStore,
} from "./shared-rotation";
import { BACKEND_TIMEOUT_MS, REFRESH_LOCK_MS } from "./timeouts";

const tokens = {
  accessToken: "access-2",
  refreshToken: "refresh-2",
  refreshTokenExpiresAt: "2030-01-01T00:00:00.000Z",
};
const success: RotateResult = { ok: true, tokens };

/** An in-memory store with Redis semantics for the four operations. */
function memoryStore() {
  const data = new Map<string, { value: string; until: number }>();
  const live = (key: string) => {
    const entry = data.get(key);
    if (entry && entry.until <= Date.now()) data.delete(key);
    return data.get(key);
  };
  const store: SharedStore = {
    async get(key) {
      return live(key)?.value ?? null;
    },
    async setIfAbsent(key, value, ttlMs) {
      if (live(key)) return false;
      data.set(key, { value, until: Date.now() + ttlMs });
      return true;
    },
    async set(key, value, ttlMs) {
      data.set(key, { value, until: Date.now() + ttlMs });
    },
    async deleteIfEquals(key, value) {
      if (live(key)?.value === value) data.delete(key);
    },
  };
  return { store, data };
}

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
};

const fast = { sleep: () => new Promise<void>((r) => setTimeout(r, 1)) };

describe("rotateShared", () => {
  beforeEach(() => resetSharedRotationWarning());

  it("calls the backend once when two instances rotate the same token together", async () => {
    const { store } = memoryStore();
    const backend = deferred<RotateResult>();
    const call = vi.fn(() => backend.promise);
    // No shared memory between the two calls: only the store connects them.
    const first = rotateShared(store, "refresh-1", call, fast);
    const second = rotateShared(store, "refresh-1", call, fast);
    await new Promise((r) => setTimeout(r, 20));
    backend.resolve(success);
    expect(await Promise.all([first, second])).toEqual([success, success]);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("holds the lock longer than the backend call may take", async () => {
    const { store } = memoryStore();
    const setIfAbsent = vi.spyOn(store, "setIfAbsent");
    await rotateShared(store, "refresh-1", async () => success);
    const ttl = setIfAbsent.mock.calls[0]?.[2] ?? 0;
    expect(ttl).toBe(REFRESH_LOCK_MS);
    expect(ttl).toBeGreaterThan(BACKEND_TIMEOUT_MS);
  });

  it("gives a later request the same pair without calling the backend again", async () => {
    const { store } = memoryStore();
    const call = vi.fn(async () => success);
    await rotateShared(store, "refresh-1", call);
    expect(await rotateShared(store, "refresh-1", call)).toEqual(success);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("keeps tokens out of the store: hashed keys, encrypted values", async () => {
    const { store, data } = memoryStore();
    await rotateShared(store, "refresh-1", async () => success);
    const dump = JSON.stringify([...data]);
    expect(dump).not.toContain("refresh-1");
    expect(dump).not.toContain("refresh-2");
    expect(dump).not.toContain("access-2");
    // The lock is released once the result is stored.
    expect([...data.keys()].every((k) => k.includes(":result:"))).toBe(true);
  });

  it("does not hand a result to a different token", async () => {
    const { store } = memoryStore();
    await rotateShared(store, "refresh-1", async () => success);
    const other = vi.fn(async (): Promise<RotateResult> => ({
      ok: true,
      tokens: {
        accessToken: "x",
        refreshToken: "y",
        refreshTokenExpiresAt: "z",
      },
    }));
    await rotateShared(store, "refresh-other", other);
    expect(other).toHaveBeenCalledTimes(1);
  });

  it("ignores a stored value that does not decrypt", async () => {
    const { store, data } = memoryStore();
    await rotateShared(store, "refresh-1", async () => success);
    const [key, entry] = [...data][0]!;
    data.set(key, { ...entry, value: "tampered" + entry.value.slice(8) });
    const call = vi.fn(async () => success);
    expect(await rotateShared(store, "refresh-1", call)).toEqual(success);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("shares a rejection, so no instance sends a dead token again", async () => {
    const { store } = memoryStore();
    const rejected: RotateResult = {
      ok: false,
      reason: "rejected",
      status: 401,
    };
    const call = vi.fn(async () => rejected);
    await rotateShared(store, "refresh-1", call);
    expect(await rotateShared(store, "refresh-1", call)).toEqual(rejected);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("does not share a temporary failure, and frees the lock for a retry", async () => {
    const { store, data } = memoryStore();
    const call = vi
      .fn<(t: string) => Promise<RotateResult>>()
      .mockResolvedValueOnce({ ok: false, reason: "unavailable", status: 503 })
      .mockResolvedValueOnce(success);
    expect(await rotateShared(store, "refresh-1", call)).toMatchObject({
      reason: "unavailable",
    });
    expect(data.size).toBe(0);
    expect(await rotateShared(store, "refresh-1", call)).toEqual(success);
  });

  it("waiting requests give up, without calling the backend, if the holder never answers", async () => {
    const { store } = memoryStore();
    const never = vi.fn(() => new Promise<RotateResult>(() => {}));
    void rotateShared(store, "refresh-1", never);
    await new Promise((r) => setTimeout(r, 5));
    const call = vi.fn(async () => success);
    expect(
      await rotateShared(store, "refresh-1", call, { ...fast, waitMs: 30 }),
    ).toEqual({ ok: false, reason: "unavailable", status: 0 });
    expect(call).not.toHaveBeenCalled();
  });

  it("rotates directly when the store is unreachable", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const down: SharedStore = {
      get: async () => {
        throw new Error("down");
      },
      setIfAbsent: async () => false,
      set: async () => {},
      deleteIfEquals: async () => {},
    };
    const call = vi.fn(async () => success);
    expect(await rotateShared(down, "refresh-1", call)).toEqual(success);
    expect(call).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("gives up rather than call the backend when the store fails while waiting", async () => {
    let calls = 0;
    const flaky: SharedStore = {
      get: async () => {
        if (++calls > 1) throw new Error("down");
        return null;
      },
      setIfAbsent: async () => false, // another instance holds the lock
      set: async () => {},
      deleteIfEquals: async () => {},
    };
    const call = vi.fn(async () => success);
    expect(await rotateShared(flaky, "refresh-1", call, fast)).toMatchObject({
      ok: false,
      reason: "unavailable",
    });
    expect(call).not.toHaveBeenCalled();
  });
});

describe("upstashStore", () => {
  afterEach(() => vi.unstubAllGlobals());

  const reply = (result: unknown, status = 200) =>
    new Response(
      JSON.stringify(status < 400 ? { result } : { error: result }),
      {
        status,
      },
    );

  it("sends commands to the REST endpoint with the token", async () => {
    const fetchMock = vi.fn(async () => reply("OK"));
    vi.stubGlobal("fetch", fetchMock);
    const store = upstashStore("https://redis.test", "secret-token");
    expect(await store.setIfAbsent("k", "v", 20_000)).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://redis.test");
    expect(new Headers(init.headers).get("authorization")).toBe(
      "Bearer secret-token",
    );
    expect(JSON.parse(String(init.body))).toEqual([
      "SET",
      "k",
      "v",
      "NX",
      "PX",
      "20000",
    ]);
  });

  it("reads a missing key and a lost race as null and false", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => reply(null)),
    );
    const store = upstashStore("https://redis.test", "t");
    expect(await store.get("k")).toBeNull();
    expect(await store.setIfAbsent("k", "v", 1)).toBe(false);
  });

  it("throws on an error reply, without the token in the message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => reply("WRONGPASS invalid password", 401)),
    );
    const store = upstashStore("https://redis.test", "secret-token");
    const error = await store.get("k").catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain("401");
    expect((error as Error).message).not.toContain("secret-token");
  });
});

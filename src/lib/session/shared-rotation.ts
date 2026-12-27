import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  hkdfSync,
  randomBytes,
  randomUUID,
} from "node:crypto";
import type { TokenPair } from "./cookies";
import { REFRESH_LOCK_MS } from "./timeouts";

/**
 * Refresh rotation shared by every instance of this app (ADR-3).
 *
 * The backend's refresh tokens are single use: if two instances each send the
 * same token, the second is taken as a stolen copy and the whole session is
 * revoked. Here one instance takes a short lock in a shared store, calls the
 * backend, and leaves the result for 30 seconds; the others wait for it.
 *
 * The store never sees a token. Keys are a hash of the presented token, and
 * the stored result is encrypted (AES-256-GCM) with a key derived from that
 * same token, so only a request already holding it can read the new pair.
 */

export type RotateResult =
  | { ok: true; tokens: TokenPair }
  | { ok: false; reason: "rejected" | "unavailable"; status: number };

/** The few store operations rotation needs. Methods throw when the store fails. */
export interface SharedStore {
  get(key: string): Promise<string | null>;
  /** Sets the key only if absent; true when this call set it. */
  setIfAbsent(key: string, value: string, ttlMs: number): Promise<boolean>;
  set(key: string, value: string, ttlMs: number): Promise<void>;
  /** Deletes the key only if it still holds `value`. */
  deleteIfEquals(key: string, value: string): Promise<void>;
}

export const RESULT_TTL_MS = 30_000;

export interface SharedRotationOptions {
  /** How long a lock outlives an instance that died holding it. Longer than the backend call's timeout. */
  lockMs?: number;
  /** How long a waiting request waits for another instance's result. */
  waitMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

const unavailable: RotateResult = {
  ok: false,
  reason: "unavailable",
  status: 0,
};

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function keysFor(refreshToken: string) {
  const id = createHash("sha256")
    .update(`divish:refresh:id:${refreshToken}`)
    .digest("base64url");
  const key = Buffer.from(
    hkdfSync("sha256", refreshToken, "divish:refresh", "result", 32),
  );
  return {
    id,
    lock: `divish:refresh:lock:${id}`,
    result: `divish:refresh:result:${id}`,
    key,
  };
}

/** Exported for tests. */
export function sealResult(
  result: RotateResult,
  key: Buffer,
  aad: string,
): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad));
  const body = Buffer.concat([
    cipher.update(JSON.stringify(result), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

function openResult(
  sealed: string,
  key: Buffer,
  aad: string,
): RotateResult | null {
  try {
    const raw = Buffer.from(sealed, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
    decipher.setAAD(Buffer.from(aad));
    decipher.setAuthTag(raw.subarray(12, 28));
    const text = Buffer.concat([
      decipher.update(raw.subarray(28)),
      decipher.final(),
    ]).toString("utf8");
    const parsed = JSON.parse(text) as RotateResult;
    if (parsed.ok && parsed.tokens?.accessToken && parsed.tokens.refreshToken)
      return parsed;
    if (!parsed.ok && parsed.reason === "rejected") return parsed;
    return null;
  } catch {
    // Unreadable or tampered with: treat as absent.
    return null;
  }
}

let warned = false;
function warnStoreDown(error: unknown) {
  if (warned) return;
  warned = true;
  console.warn(
    "Shared refresh store unreachable; rotating without it:",
    error instanceof Error ? error.message : String(error),
  );
}

/**
 * Rotates `refreshToken` through `store`, so that across all instances the
 * backend sees it at most once. `call` sends it to the backend and never throws.
 */
export async function rotateShared(
  store: SharedStore,
  refreshToken: string,
  call: (refreshToken: string) => Promise<RotateResult>,
  options: SharedRotationOptions = {},
): Promise<RotateResult> {
  const {
    lockMs = REFRESH_LOCK_MS,
    waitMs = REFRESH_LOCK_MS,
    sleep = defaultSleep,
    now = Date.now,
  } = options;
  const k = keysFor(refreshToken);
  const owner = randomUUID();
  const deadline = now() + waitMs;
  let delay = 100;
  let first = true;

  for (;;) {
    let acquired: boolean;
    try {
      const sealed = await store.get(k.result);
      const done = sealed ? openResult(sealed, k.key, k.id) : null;
      if (done) return done;
      acquired = await store.setIfAbsent(k.lock, owner, lockMs);
    } catch (error) {
      // Store unreachable on the first try: rotate directly, as a single
      // instance would, rather than leave every user unable to refresh. Once
      // this request has seen another instance holding the lock, calling the
      // backend too would end the session, so it gives up instead.
      if (first) {
        warnStoreDown(error);
        return call(refreshToken);
      }
      return unavailable;
    }
    first = false;

    if (acquired) {
      const result = await call(refreshToken);
      try {
        // A temporary failure is not shared: the next request may try again.
        if (result.ok || result.reason === "rejected")
          await store.set(
            k.result,
            sealResult(result, k.key, k.id),
            RESULT_TTL_MS,
          );
        await store.deleteIfEquals(k.lock, owner);
      } catch (error) {
        warnStoreDown(error);
      }
      return result;
    }

    if (now() >= deadline) return unavailable;
    await sleep(Math.min(delay, Math.max(0, deadline - now())));
    delay = Math.min(delay * 2, 1_000);
  }
}

/** For tests. */
export function resetSharedRotationWarning(): void {
  warned = false;
}

const DELETE_IF_EQUALS =
  "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";

/** An Upstash Redis database over its REST API (one HTTPS request per command). */
export function upstashStore(
  baseUrl: string,
  token: string,
  timeoutMs = 2_000,
): SharedStore {
  async function command(args: Array<string | number>): Promise<unknown> {
    const res = await fetch(baseUrl, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(args.map(String)),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = (await res.json().catch(() => null)) as {
      result?: unknown;
      error?: string;
    } | null;
    if (!res.ok || !body || body.error !== undefined)
      throw new Error(
        `Upstash ${String(args[0])} failed (${res.status}${body?.error ? `: ${body.error}` : ""})`,
      );
    return body.result ?? null;
  }

  return {
    async get(key) {
      const value = await command(["GET", key]);
      return typeof value === "string" ? value : null;
    },
    async setIfAbsent(key, value, ttlMs) {
      return (await command(["SET", key, value, "NX", "PX", ttlMs])) === "OK";
    },
    async set(key, value, ttlMs) {
      await command(["SET", key, value, "PX", ttlMs]);
    },
    async deleteIfEquals(key, value) {
      await command(["EVAL", DELETE_IF_EQUALS, 1, key, value]);
    },
  };
}

import "server-only";
import { createHash } from "node:crypto";
import { backendJson } from "./backend";
import type { TokenPair } from "./cookies";

/**
 * Rotates a refresh token at most once, however many requests ask at the same
 * time. The backend's refresh tokens are single use: sending one twice revokes
 * the whole session, so parallel requests must share one rotation.
 *
 * Results are kept for 30 seconds so a request that still carries the old
 * token (sent before the browser stored the new cookie) gets the same pair.
 * This is per process: see ADR-3 for running several instances.
 */
export type RotateResult =
  | { ok: true; tokens: TokenPair }
  | { ok: false; reason: "rejected" | "unavailable"; status: number };

const KEEP_MS = 30_000;
const flights = new Map<
  string,
  { result: Promise<RotateResult>; until: number }
>();

const keyOf = (token: string) =>
  createHash("sha256").update(token).digest("base64url");

function prune(now: number) {
  for (const [key, flight] of flights)
    if (flight.until < now) flights.delete(key);
}

async function callBackend(refreshToken: string): Promise<RotateResult> {
  try {
    const { status, body } = await backendJson("/api/v1/auth/refresh-token", {
      refreshToken,
    });
    const tokens = (body as { data?: { tokens?: TokenPair } } | null)?.data
      ?.tokens;
    if (status === 200 && tokens?.accessToken && tokens.refreshToken)
      return { ok: true, tokens };
    return {
      ok: false,
      reason:
        status === 400 || status === 401 || status === 403
          ? "rejected"
          : "unavailable",
      status,
    };
  } catch {
    return { ok: false, reason: "unavailable", status: 0 };
  }
}

export function rotateRefreshToken(
  refreshToken: string,
  now = Date.now(),
): Promise<RotateResult> {
  prune(now);
  const key = keyOf(refreshToken);
  const existing = flights.get(key);
  if (existing) return existing.result;
  const result = callBackend(refreshToken).then((r) => {
    // A temporary failure must not stick: the next request may try again.
    if (!r.ok && r.reason === "unavailable") flights.delete(key);
    return r;
  });
  flights.set(key, { result, until: now + KEEP_MS });
  return result;
}

/** For tests. */
export function resetRefreshFlights(): void {
  flights.clear();
}

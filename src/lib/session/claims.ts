/**
 * Reads an access token's claims WITHOUT verifying it. Used only to route and
 * to decide when to refresh; the backend verifies every token it receives.
 */
export type Role = "PATIENT" | "DOCTOR" | "ADMIN";

export interface AccessClaims {
  userId: string;
  role: Role;
  mfaVerified: boolean;
  /** Expiry, in milliseconds since the epoch. */
  expiresAt: number;
}

const ROLES = new Set<Role>(["PATIENT", "DOCTOR", "ADMIN"]);

function decodeSegment(segment: string): unknown {
  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
}

export function readClaims(
  token: string | undefined | null,
): AccessClaims | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const p = decodeSegment(parts[1]) as Record<string, unknown>;
    const role = p.role as Role;
    const sub =
      typeof p.sub === "string"
        ? p.sub
        : typeof p.userId === "string"
          ? p.userId
          : null;
    if (!sub || !ROLES.has(role) || typeof p.exp !== "number") return null;
    return {
      userId: sub,
      role,
      mfaVerified: p.mfaVerified === true,
      expiresAt: p.exp * 1000,
    };
  } catch {
    return null;
  }
}

/** True when the token is missing, unreadable, or expires within `marginMs`. */
export function needsRefresh(
  claims: AccessClaims | null,
  now = Date.now(),
  marginMs = 60_000,
): boolean {
  return !claims || claims.expiresAt - now <= marginMs;
}

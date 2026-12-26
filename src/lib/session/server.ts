import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { serverEnv } from "@/config/server-env";
import { createApiClient, type ApiClient } from "@/lib/api/client";
import { backendFetch } from "./backend";
import { readClaims, type AccessClaims, type Role } from "./claims";
import { cookieNames } from "./cookies";
import { ROLE_HOME } from "./guard";
import type { SessionUser } from "./types";

export type { SessionUser };

/** The access token for this request (middleware has already refreshed it if needed). */
export async function currentAccessToken(): Promise<string | null> {
  return (await cookies()).get(cookieNames().access)?.value ?? null;
}

export const currentClaims = cache(async (): Promise<AccessClaims | null> =>
  readClaims(await currentAccessToken()),
);

/** An API client for Server Components and route handlers, acting as the signed-in user. */
export async function serverApi(): Promise<ApiClient> {
  const token = await currentAccessToken();
  return createApiClient({
    baseUrl: serverEnv().API_BASE_URL,
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

/** An API client for public data (no session). */
export function publicServerApi(): ApiClient {
  return createApiClient({ baseUrl: serverEnv().API_BASE_URL });
}

export type SessionLookup =
  | { status: "ok"; user: SessionUser }
  | { status: "signed-out" }
  | { status: "unavailable" };

/**
 * The signed-in user, from the backend (so a deactivated account is noticed).
 * Cached per request. "unavailable" (backend down) is kept apart from
 * "signed-out" so a layout shows an error instead of bouncing to sign-in.
 */
export const lookupSession = cache(async (): Promise<SessionLookup> => {
  const token = await currentAccessToken();
  if (!token) return { status: "signed-out" };
  try {
    const res = await backendFetch("/api/v1/auth/me", { accessToken: token });
    if (res.status === 401 || res.status === 403)
      return { status: "signed-out" };
    if (!res.ok) return { status: "unavailable" };
    const body = (await res.json()) as { data?: { user?: SessionUser } };
    return body.data?.user
      ? { status: "ok", user: body.data.user }
      : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
});

export async function getSessionUser(): Promise<SessionUser | null> {
  const result = await lookupSession();
  return result.status === "ok" ? result.user : null;
}

/** Thrown by requireUser when the backend can't be reached; the area's error boundary shows it. */
export class SessionUnavailableError extends Error {
  constructor() {
    super(
      "We couldn't reach the Divish Telemedicine service. Please try again in a moment.",
    );
    this.name = "SessionUnavailableError";
  }
}

/**
 * For a signed-in area's layout: the user, or a redirect. A session the
 * backend no longer accepts is cleared through /api/session/expired.
 */
export async function requireUser(role?: Role): Promise<SessionUser> {
  const result = await lookupSession();
  if (result.status === "unavailable") throw new SessionUnavailableError();
  if (result.status === "signed-out") redirect("/api/session/expired");
  if (role && result.user.role !== role) redirect(ROLE_HOME[result.user.role]);
  return result.user;
}

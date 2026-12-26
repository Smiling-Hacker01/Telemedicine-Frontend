import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/config/env";
import { serverEnv } from "@/config/server-env";
import {
  readClaims,
  needsRefresh,
  type AccessClaims,
} from "@/lib/session/claims";
import { clearSession, cookieNames, writeTokens } from "@/lib/session/cookies";
import { decideRoute } from "@/lib/session/guard";
import { rotateRefreshToken } from "@/lib/session/refresh";
import { buildCsp } from "@/lib/security/csp";

/**
 * Runs before every page and API proxy call:
 * 1. refreshes the session when the access token is about to expire (the only
 *    place that does, because only here can new cookies reach both the code
 *    that runs next and the browser);
 * 2. sends visitors to the right area for their role;
 * 3. sets a per-request Content Security Policy.
 */
export async function middleware(request: NextRequest) {
  const names = cookieNames();
  const requestHeaders = new Headers(request.headers);
  const pending: Array<(res: NextResponse) => void> = [];

  let claims: AccessClaims | null = readClaims(
    request.cookies.get(names.access)?.value,
  );
  const refreshToken = request.cookies.get(names.refresh)?.value;

  if (refreshToken && needsRefresh(claims)) {
    const rotated = await rotateRefreshToken(refreshToken);
    if (rotated.ok) {
      const nextClaims = readClaims(rotated.tokens.accessToken);
      if (nextClaims) {
        claims = nextClaims;
        const expires = new Date(nextClaims.expiresAt);
        request.cookies.set(names.access, rotated.tokens.accessToken);
        request.cookies.set(names.refresh, rotated.tokens.refreshToken);
        pending.push((res) =>
          writeTokens(res.cookies, rotated.tokens, expires),
        );
      }
    } else if (rotated.reason === "rejected") {
      claims = null;
      request.cookies.delete(names.access);
      request.cookies.delete(names.refresh);
      pending.push((res) => clearSession(res.cookies));
    }
  } else if (!refreshToken && claims) {
    // An access token without its refresh token is a half-ended session.
    claims = needsRefresh(claims, Date.now(), 0) ? null : claims;
  }
  requestHeaders.set("cookie", request.cookies.toString());

  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const decision = isApi
    ? { kind: "next" as const }
    : decideRoute(pathname, search, claims);

  let response: NextResponse;
  if (decision.kind === "redirect") {
    response = NextResponse.redirect(new URL(decision.to, request.url));
  } else if (decision.kind === "sign-in") {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("returnTo", decision.returnTo);
    response = NextResponse.redirect(url);
  } else {
    const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
    const csp = buildCsp({
      nonce,
      wsBaseUrl: publicEnv.NEXT_PUBLIC_WS_BASE_URL,
      connectOrigins: serverEnv().CSP_CONNECT_ORIGINS,
      dev: process.env.NODE_ENV !== "production",
      httpsOnly: publicEnv.NEXT_PUBLIC_APP_URL.startsWith("https://"),
    });
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("content-security-policy", csp);
    response = NextResponse.next({ request: { headers: requestHeaders } });
    if (!isApi) response.headers.set("content-security-policy", csp);
  }

  for (const apply of pending) apply(response);
  return response;
}

export const config = {
  runtime: "nodejs",
  matcher: [
    // Everything except Next's own static files and public assets.
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|brand/|robots.txt).*)",
  ],
};

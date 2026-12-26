import "server-only";
import { serverEnv } from "@/config/server-env";

/**
 * Session cookies. Only the Next.js server reads them; browser JavaScript
 * can't (httpOnly). With Secure cookies the `__Host-` prefix also pins them
 * to this exact host and path.
 */
export interface SessionCookieNames {
  access: string;
  refresh: string;
  mfaTicket: string;
}

export function cookieNames(
  secure = serverEnv().SESSION_COOKIE_SECURE,
): SessionCookieNames {
  const prefix = secure ? "__Host-" : "";
  return {
    access: `${prefix}dt_at`,
    refresh: `${prefix}dt_rt`,
    mfaTicket: `${prefix}dt_mfa`,
  };
}

export interface CookieOptions {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  expires?: Date;
  maxAge?: number;
}

export function cookieOptions(expires: Date): CookieOptions {
  return {
    httpOnly: true,
    secure: serverEnv().SESSION_COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    expires,
  };
}

/** The part of Next's cookie stores the session code needs. */
export interface CookieWriter {
  set(name: string, value: string, options: CookieOptions): unknown;
  delete(options: { name: string; path: string; secure?: boolean }): unknown;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

/** Access cookie lives as long as the token; refresh cookie as long as the refresh token. */
export function writeTokens(
  store: CookieWriter,
  tokens: TokenPair,
  accessExpiresAt: Date,
): void {
  const names = cookieNames();
  store.set(names.access, tokens.accessToken, cookieOptions(accessExpiresAt));
  store.set(
    names.refresh,
    tokens.refreshToken,
    cookieOptions(new Date(tokens.refreshTokenExpiresAt)),
  );
  store.delete({
    name: names.mfaTicket,
    path: "/",
    secure: serverEnv().SESSION_COOKIE_SECURE,
  });
}

export function clearSession(store: CookieWriter): void {
  const names = cookieNames();
  const secure = serverEnv().SESSION_COOKIE_SECURE;
  for (const name of [names.access, names.refresh, names.mfaTicket]) {
    store.delete({ name, path: "/", secure });
  }
}

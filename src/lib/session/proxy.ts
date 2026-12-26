import "server-only";
import { serverEnv } from "@/config/server-env";
import { problem } from "./http";

/**
 * Paths the proxy refuses: they take or return tokens, which only the session
 * routes may handle. Everything else under /api/v1 is forwarded as is; the
 * backend decides who may do what.
 */
const BLOCKED =
  /^api\/v1\/auth\/(login|register|refresh-token|logout|logout-all|mfa\/login|mfa\/recovery-login|mfa\/verify|change-password)\/?$/;
const ALLOWED = /^api\/v1\/[A-Za-z0-9._~\-/]+$/;

/**
 * x-forwarded-for carries the browser's address, so the backend's per-IP
 * limits (login attempts above all) apply per user and not to this server.
 */
const REQUEST_HEADERS = [
  "accept",
  "content-type",
  "idempotency-key",
  "x-correlation-id",
  "if-none-match",
  "x-forwarded-for",
];
const RESPONSE_HEADERS = [
  "content-type",
  "content-disposition",
  "content-length",
  "cache-control",
  "etag",
  "retry-after",
  "x-correlation-id",
  "x-idempotent-replay",
];

export function proxyTarget(segments: string[]): string | null {
  const path = segments.map((s) => decodeURIComponent(s)).join("/");
  if (
    !ALLOWED.test(path) ||
    path.split("/").some((s) => s === ".." || s === ".")
  )
    return null;
  if (BLOCKED.test(path)) return null;
  return path;
}

export async function forward(
  request: Request,
  segments: string[],
  accessToken: string | null,
): Promise<Response> {
  const path = proxyTarget(segments);
  if (!path)
    return problem(404, "NOT_FOUND", "There is nothing at this address.");

  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);

  const search = new URL(request.url).search;
  const hasBody = !["GET", "HEAD"].includes(request.method);

  let upstream: Response;
  try {
    upstream = await fetch(`${serverEnv().API_BASE_URL}/${path}${search}`, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      // Required by Node's fetch to stream a request body.
      ...(hasBody ? { duplex: "half" } : {}),
      cache: "no-store",
      redirect: "manual",
      signal: request.signal,
    } as RequestInit);
  } catch {
    return problem(
      502,
      "UPSTREAM_UNAVAILABLE",
      "We couldn't reach the Divish Telemedicine service. Please try again.",
    );
  }

  const out = new Headers();
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  if (!out.has("cache-control")) out.set("cache-control", "no-store");
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

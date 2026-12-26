/** Small HTTP helpers shared by the proxy and the session routes. */

export function problem(
  status: number,
  errorCode: string,
  detail: string,
  headers?: HeadersInit,
): Response {
  const h = new Headers(headers);
  h.set("content-type", "application/problem+json");
  h.set("cache-control", "no-store");
  return new Response(
    JSON.stringify({ status, title: errorCode, errorCode, detail }),
    { status, headers: h },
  );
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Writes must come from this app's own pages. With SameSite=Lax cookies this
 * closes the remaining cross-site request paths.
 */
export function isSameOriginWrite(request: Request, appUrl: string): boolean {
  if (SAFE_METHODS.has(request.method)) return true;
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  try {
    return (
      new URL(origin).origin === new URL(appUrl).origin ||
      origin === new URL(request.url).origin
    );
  } catch {
    return false;
  }
}

export function json(body: unknown, init: ResponseInit = {}): Response {
  const h = new Headers(init.headers);
  h.set("content-type", "application/json");
  h.set("cache-control", "no-store");
  return new Response(JSON.stringify(body), { ...init, headers: h });
}

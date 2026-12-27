import "server-only";
import { headers as requestHeaders } from "next/headers";
import { serverEnv } from "@/config/server-env";
import { BACKEND_TIMEOUT_MS } from "./timeouts";

/**
 * The browser's address, as the load balancer (or Next.js) recorded it, for
 * the backend's per-IP limits. Null outside a request (middleware, scripts).
 */
async function clientAddress(): Promise<string | null> {
  try {
    return (await requestHeaders()).get("x-forwarded-for");
  } catch {
    return null;
  }
}

/** Calls the backend from the Next.js server. `path` starts with `/api/v1/` or `/healthz`. */
export async function backendFetch(
  path: string,
  init: RequestInit & { accessToken?: string; timeoutMs?: number } = {},
): Promise<Response> {
  const {
    accessToken,
    timeoutMs = BACKEND_TIMEOUT_MS,
    headers,
    ...rest
  } = init;
  const h = new Headers(headers);
  if (accessToken) h.set("authorization", `Bearer ${accessToken}`);
  if (!h.has("accept")) h.set("accept", "application/json");
  if (!h.has("x-forwarded-for")) {
    const address = await clientAddress();
    if (address) h.set("x-forwarded-for", address);
  }
  return fetch(`${serverEnv().API_BASE_URL}${path}`, {
    ...rest,
    headers: h,
    cache: "no-store",
    redirect: "manual",
    signal: rest.signal ?? AbortSignal.timeout(timeoutMs),
  });
}

/** POSTs JSON and returns the status and parsed body (null when there is none). */
export async function backendJson(
  path: string,
  body: unknown,
  init: { accessToken?: string; headers?: HeadersInit } = {},
): Promise<{ status: number; body: unknown; headers: Headers }> {
  const res = await backendFetch(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...Object.fromEntries(new Headers(init.headers)),
    },
    body: JSON.stringify(body ?? {}),
    accessToken: init.accessToken,
  });
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }
  return { status: res.status, body: parsed, headers: res.headers };
}

import createClient, { type Client } from "openapi-fetch";
import { apiErrorFromBody, networkError } from "./errors";
import type { paths } from "./schema";

export type ApiClient = Client<paths>;

/** Where browser code sends API calls: the app's own proxy, which adds the session. */
export const BROWSER_API_BASE = "/api/backend";

interface CreateOptions {
  baseUrl: string;
  headers?: Record<string, string>;
  fetch?: typeof globalThis.fetch;
}

export function createApiClient(options: CreateOptions): ApiClient {
  return createClient<paths>({
    baseUrl: options.baseUrl,
    headers: options.headers,
    fetch: options.fetch,
  });
}

/** The client used by browser code (TanStack Query hooks). One instance per tab. */
let browserClient: ApiClient | undefined;
export function browserApi(): ApiClient {
  if (!browserClient) {
    browserClient = createApiClient({ baseUrl: BROWSER_API_BASE });
    browserClient.use({
      onRequest: ({ request }) => withoutTrailingSlash(request),
    });
  }
  return browserClient;
}

/**
 * Some API paths are declared with a trailing slash ("/availability/").
 * Next.js answers such a URL with a redirect before the proxy sees it, so the
 * slash is dropped here; the backend accepts both forms.
 */
export async function withoutTrailingSlash(request: Request): Promise<Request> {
  const url = new URL(request.url);
  if (url.pathname.length <= 1 || !url.pathname.endsWith("/")) return request;
  url.pathname = url.pathname.replace(/\/+$/, "");
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  return new Request(url, {
    method: request.method,
    headers: request.headers,
    // Buffered: streaming a request body needs HTTP/2 in some browsers. API bodies are small JSON.
    body: hasBody ? await request.arrayBuffer() : undefined,
    credentials: request.credentials,
    cache: request.cache,
    redirect: request.redirect,
    signal: request.signal,
  });
}

interface FetchResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/**
 * Awaits an openapi-fetch call and returns its body, or throws an ApiError
 * (also for network failures), so callers handle one error type.
 */
export async function unwrap<T>(call: Promise<FetchResult<T>>): Promise<T> {
  let result: FetchResult<T>;
  try {
    result = await call;
  } catch (cause) {
    throw networkError(cause);
  }
  if (!result.response.ok || result.error !== undefined) {
    throw apiErrorFromBody(
      result.response.status,
      result.error,
      result.response.headers,
    );
  }
  return result.data as T;
}

/** The `data` of a success envelope. */
export async function unwrapData<T extends { data: unknown }>(
  call: Promise<FetchResult<T>>,
): Promise<T["data"]> {
  return (await unwrap(call)).data;
}

/** A fresh key for one user intent (a booking, a refund). Reuse it when retrying that intent. */
export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

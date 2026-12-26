import { apiErrorFromResponse, networkError } from "./errors";

/**
 * Calls the app's own session routes (`/api/session/*`), which hold the
 * tokens. Answers carry only what the page needs; failures become ApiError.
 */
export async function sessionRequest<T>(
  path: string,
  body?: unknown,
  method: "POST" | "GET" = "POST",
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/session/${path}`, {
      method,
      headers:
        body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (cause) {
    throw networkError(cause);
  }
  if (!response.ok) throw await apiErrorFromResponse(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

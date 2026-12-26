/** One shape for every failure the UI handles, from the backend or the network. */

export interface FieldError {
  /** Dotted path, e.g. `medications.0.name`; empty for the whole request. */
  path: string;
  message: string;
  code?: string;
  location?: string;
}

interface ApiErrorInit {
  status: number;
  errorCode: string;
  detail: string;
  fieldErrors?: FieldError[];
  retryAfterSeconds?: number | null;
  correlationId?: string | null;
}

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode: string;
  readonly detail: string;
  readonly fieldErrors: FieldError[];
  readonly retryAfterSeconds: number | null;
  readonly correlationId: string | null;

  constructor(init: ApiErrorInit) {
    super(init.detail);
    this.name = "ApiError";
    this.status = init.status;
    this.errorCode = init.errorCode;
    this.detail = init.detail;
    this.fieldErrors = init.fieldErrors ?? [];
    this.retryAfterSeconds = init.retryAfterSeconds ?? null;
    this.correlationId = init.correlationId ?? null;
  }

  /** True when the request never got an answer (offline, DNS, CORS, abort). */
  get isNetwork(): boolean {
    return this.status === 0;
  }

  /** Whether trying the same request again later can help. */
  get isRetryable(): boolean {
    return this.isNetwork || this.status === 429 || this.status >= 500;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function isFieldError(v: unknown): v is FieldError {
  return (
    isRecord(v) && typeof v.path === "string" && typeof v.message === "string"
  );
}

const FALLBACK_DETAIL: Record<number, string> = {
  401: "Your session has ended. Please sign in again.",
  403: "You don't have access to this.",
  404: "We couldn't find what you were looking for.",
  429: "Too many attempts. Please wait a moment and try again.",
  503: "The service is briefly unavailable. Please try again shortly.",
};

export function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds);
  const at = Date.parse(value);
  if (Number.isNaN(at)) return null;
  const diff = Math.ceil((at - Date.now()) / 1000);
  return diff > 0 ? diff : null;
}

/** Builds an ApiError from the backend's problem body (or whatever came back). */
export function apiErrorFromBody(
  status: number,
  body: unknown,
  headers?: Pick<Headers, "get">,
): ApiError {
  const b = isRecord(body) ? body : {};
  return new ApiError({
    status,
    errorCode: typeof b.errorCode === "string" ? b.errorCode : `HTTP_${status}`,
    detail:
      typeof b.detail === "string" && b.detail.trim()
        ? b.detail
        : (FALLBACK_DETAIL[status] ??
          (status >= 500
            ? "Something went wrong on our side. Please try again."
            : "The request could not be completed.")),
    fieldErrors: Array.isArray(b.errors) ? b.errors.filter(isFieldError) : [],
    retryAfterSeconds: parseRetryAfter(headers?.get("retry-after") ?? null),
    correlationId:
      headers?.get("x-correlation-id") ??
      (typeof b.correlationId === "string" ? b.correlationId : null),
  });
}

export async function apiErrorFromResponse(
  response: Response,
): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await response.clone().json();
  } catch {
    body = null;
  }
  return apiErrorFromBody(response.status, body, response.headers);
}

export function networkError(cause?: unknown): ApiError {
  const aborted = cause instanceof DOMException && cause.name === "AbortError";
  return new ApiError({
    status: 0,
    errorCode: aborted ? "ABORTED" : "NETWORK_ERROR",
    detail: aborted
      ? "The request was cancelled."
      : "We couldn't reach Divish Telemedicine. Check your connection and try again.",
  });
}

/** A message fit to show for any thrown value. */
export function errorMessage(error: unknown): string {
  if (isApiError(error)) return error.detail;
  return "Something went wrong. Please try again.";
}

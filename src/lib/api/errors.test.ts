import { describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiErrorFromBody,
  apiErrorFromResponse,
  errorMessage,
  networkError,
  parseRetryAfter,
} from "./errors";

describe("apiErrorFromBody", () => {
  it("keeps the backend's code, detail, field errors and correlation id", () => {
    const e = apiErrorFromBody(
      422,
      {
        errorCode: "VALIDATION_ERROR",
        detail: "Check the form.",
        errors: [{ path: "email", message: "Invalid email" }, { bogus: true }],
      },
      new Headers({ "x-correlation-id": "corr-1", "retry-after": "5" }),
    );
    expect(e).toBeInstanceOf(ApiError);
    expect(e.errorCode).toBe("VALIDATION_ERROR");
    expect(e.detail).toBe("Check the form.");
    expect(e.fieldErrors).toEqual([
      { path: "email", message: "Invalid email" },
    ]);
    expect(e.correlationId).toBe("corr-1");
    expect(e.retryAfterSeconds).toBe(5);
  });

  it("falls back to a readable message when the body has none", () => {
    expect(apiErrorFromBody(429, null).detail).toMatch(/Too many attempts/);
    expect(apiErrorFromBody(500, "<html>").detail).toMatch(/our side/);
    expect(apiErrorFromBody(418, {}).errorCode).toBe("HTTP_418");
    expect(apiErrorFromBody(400, { detail: "   " }).detail).toBe(
      "The request could not be completed.",
    );
  });

  it("says which failures are worth retrying", () => {
    expect(apiErrorFromBody(503, {}).isRetryable).toBe(true);
    expect(apiErrorFromBody(429, {}).isRetryable).toBe(true);
    expect(apiErrorFromBody(409, {}).isRetryable).toBe(false);
    expect(networkError().isRetryable).toBe(true);
  });
});

describe("apiErrorFromResponse", () => {
  it("reads a JSON problem and survives a body that isn't JSON", async () => {
    const json = await apiErrorFromResponse(
      new Response('{"errorCode":"SLOT_TAKEN","detail":"Taken."}', {
        status: 409,
      }),
    );
    expect(json.errorCode).toBe("SLOT_TAKEN");
    const text = await apiErrorFromResponse(
      new Response("Bad gateway", { status: 502 }),
    );
    expect(text.errorCode).toBe("HTTP_502");
  });
});

describe("parseRetryAfter", () => {
  it("reads seconds and HTTP dates, and ignores nonsense", () => {
    expect(parseRetryAfter("12")).toBe(12);
    expect(parseRetryAfter("0.2")).toBe(1);
    expect(parseRetryAfter(null)).toBeNull();
    expect(parseRetryAfter("soon")).toBeNull();
    vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") });
    expect(parseRetryAfter("Thu, 01 Jan 2026 00:00:30 GMT")).toBe(30);
    expect(parseRetryAfter("Wed, 31 Dec 2025 00:00:00 GMT")).toBeNull();
    vi.useRealTimers();
  });
});

describe("networkError and errorMessage", () => {
  it("tells a cancelled request from a lost connection", () => {
    expect(networkError(new DOMException("x", "AbortError")).errorCode).toBe(
      "ABORTED",
    );
    expect(networkError(new TypeError("x")).errorCode).toBe("NETWORK_ERROR");
    expect(networkError().isNetwork).toBe(true);
  });

  it("never shows a raw exception to the user", () => {
    expect(
      errorMessage(new Error("TypeError: undefined is not a function")),
    ).toBe("Something went wrong. Please try again.");
    expect(
      errorMessage(apiErrorFromBody(404, { detail: "No such doctor." })),
    ).toBe("No such doctor.");
  });
});

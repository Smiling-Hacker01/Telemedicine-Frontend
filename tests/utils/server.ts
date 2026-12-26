import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

/** The browser's API base, as the app's proxy serves it. */
export const APP = "http://localhost:3001";
export const API = `${APP}/api/backend/api/v1`;
export const SESSION = `${APP}/api/session`;

export const server = setupServer();

/** Starts MSW for this test file. Unhandled requests fail the test: nothing reaches a real network. */
export function startMockServer() {
  beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
  return server;
}

/** The backend's success envelope. */
export const ok = <T>(data: T, meta?: Record<string, unknown>) =>
  HttpResponse.json({ success: true, data, ...(meta ? { meta } : {}) });

/** The backend's problem document. */
export const problem = (
  status: number,
  errorCode: string,
  detail: string,
  errors?: unknown[],
) =>
  HttpResponse.json(
    { status, errorCode, detail, ...(errors ? { errors } : {}) },
    { status },
  );

export { http, HttpResponse };

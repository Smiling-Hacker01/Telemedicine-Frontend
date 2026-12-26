import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// The same variables .env.example documents, so config modules load in tests.
// Set outright, not defaulted: tests must not depend on the shell or CI
// environment they run in.
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3001";
process.env.NEXT_PUBLIC_WS_BASE_URL = "ws://localhost:3000";
process.env.NEXT_PUBLIC_SMS_ENABLED = "false";
process.env.API_BASE_URL = "http://backend.test";
process.env.SESSION_COOKIE_SECURE = "false";
process.env.CSP_CONNECT_ORIGINS = "";

// "server-only" throws outside a React Server environment; tests import server modules directly.
vi.mock("server-only", () => ({}));

afterEach(() => cleanup());

// jsdom lacks these; Radix and responsive code touch them.
if (typeof window !== "undefined") {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  window.HTMLElement.prototype.scrollIntoView ??= () => {};
  window.HTMLElement.prototype.hasPointerCapture ??= () => false;
  window.HTMLElement.prototype.releasePointerCapture ??= () => {};
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

// Browsers resolve relative request URLs against the page; Node's Request
// doesn't. The app calls its own proxy with relative paths (/api/backend/...),
// so resolve them against jsdom's page URL the way a browser would.
if (typeof window !== "undefined") {
  const NativeRequest = globalThis.Request;
  const resolve = (input: RequestInfo | URL) =>
    typeof input === "string" && input.startsWith("/")
      ? new URL(input, window.location.origin)
      : input;
  globalThis.Request = class extends NativeRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(resolve(input), init);
    }
  } as typeof Request;
  const nativeFetch = globalThis.fetch;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
    nativeFetch(resolve(input), init)) as typeof fetch;
}

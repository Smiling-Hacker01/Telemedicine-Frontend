import { vi } from "vitest";

/**
 * A stand-in for next/navigation in component tests. The URL lives in
 * `location`, so code that reads search params sees what replace/push wrote.
 * Use with: vi.mock("next/navigation", () => import("../utils/navigation"))
 */
export const router = {
  push: vi.fn((href: string) => window.history.pushState(null, "", href)),
  replace: vi.fn((href: string) => window.history.replaceState(null, "", href)),
  refresh: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  prefetch: vi.fn(),
};

export function useRouter() {
  return router;
}

export function usePathname() {
  return window.location.pathname;
}

export function useSearchParams() {
  return new URLSearchParams(window.location.search);
}

export function redirect(href: string): never {
  throw new Error(`redirect:${href}`);
}

export function notFound(): never {
  throw new Error("notFound");
}

/** Sets the page URL before rendering. */
export function visit(path: string) {
  window.history.replaceState(null, "", path);
}

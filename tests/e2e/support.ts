import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { createHmac } from "node:crypto";

/**
 * Helpers for journeys against a running, seeded backend. The password always
 * comes from the environment; only the seed's account names have defaults.
 */
/** The same default as playwright.config.ts. */
export const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3001";

/** The accounts' password, read when a role signs in. */
export function password(): string {
  const value = process.env.E2E_PASSWORD;
  if (!value) throw new Error("E2E_PASSWORD is not set");
  return value;
}
export const ACCOUNTS = {
  patient: process.env.E2E_PATIENT_EMAIL ?? "rahul.verma@example.com",
  doctor: process.env.E2E_DOCTOR_EMAIL ?? "dr.sharma@divish.local",
  admin: process.env.E2E_ADMIN_EMAIL ?? "admin@divish.local",
} as const;

/** Where the setup project keeps each role's signed-in browser state (git-ignored). */
export const storageFor = (who: keyof typeof ACCOUNTS) =>
  `tests/e2e/.auth/${who}.json`;

/** The admin's authenticator secret (base32). Admin journeys are skipped without it. */
export const ADMIN_TOTP_SECRET = process.env.E2E_ADMIN_TOTP_SECRET;

/** RFC 6238 code, as an authenticator app shows it. */
export function totp(secretBase32: string, at = Date.now()): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of secretBase32.replace(/=+$/, "").toUpperCase())
    bits += alphabet.indexOf(c).toString(2).padStart(5, "0");
  const key = Buffer.from(
    (bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)),
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const h = createHmac("sha1", key).update(counter).digest();
  const o = h[h.length - 1]! & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** Signs in through the app's own session routes, so the browser holds the httpOnly cookies. */
export async function signIn(
  page: Page,
  who: keyof typeof ACCOUNTS,
): Promise<void> {
  const origin = new URL(BASE_URL).origin;
  const res = await page.request.post("/api/session/sign-in", {
    headers: { origin },
    data: { email: ACCOUNTS[who], password: password() },
  });
  expect(res.ok(), `sign-in as ${who}: ${res.status()}`).toBeTruthy();
  const body = (await res.json()) as { mfaRequired: boolean };
  if (body.mfaRequired) {
    if (!ADMIN_TOTP_SECRET) throw new Error("E2E_ADMIN_TOTP_SECRET is not set");
    const step = await page.request.post("/api/session/two-step", {
      headers: { origin },
      data: { totpToken: totp(ADMIN_TOTP_SECRET) },
    });
    expect(step.ok(), `two-step: ${step.status()}`).toBeTruthy();
  }
}

/** No serious or critical WCAG 2.2 A/AA problems on the page as it stands. */
export async function expectAccessible(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // The dev-only Next.js indicator is not part of the app.
    .exclude("nextjs-portal")
    .analyze();
  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(
    serious.map(
      (v) =>
        `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`,
    ),
  ).toEqual([]);
}

/**
 * Nothing sticks out sideways at this width: the page doesn't scroll
 * sideways, and no element ends past the right edge (which a clipped
 * container would hide from the scroll check). Content inside a deliberate
 * horizontal scroller, such as the day strip, is allowed.
 */
export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const problems = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const out: string[] = [];
    const pageOverflow =
      document.documentElement.scrollWidth - window.innerWidth;
    if (pageOverflow > 0)
      out.push(`page scrolls sideways by ${pageOverflow}px`);
    // Inside a box that scrolls or clips sideways, wide content can't push
    // the page; the box itself is still checked.
    const contained = (el: Element | null): boolean => {
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        const o = getComputedStyle(e).overflowX;
        if (o !== "visible") return true;
      }
      return false;
    };
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.right <= width + 1) continue;
      if (
        getComputedStyle(el).position === "fixed" ||
        contained(el.parentElement)
      )
        continue;
      out.push(
        `${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 3).join(".")} ends at ${Math.round(r.right)}px`,
      );
      if (out.length >= 5) break;
    }
    return out;
  });
  expect(problems).toEqual([]);
}

/** Waits until loading skeletons are gone. */
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, {
    timeout: 15_000,
  });
}

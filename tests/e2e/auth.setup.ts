import { test as setup } from "@playwright/test";
import { ADMIN_TOTP_SECRET, storageFor, signIn } from "./support";

/**
 * Signs each role in once and saves the browser state for the other tests.
 * Signing in per test would trip the backend's login rate limit, and an
 * authenticator code can't be used twice in its 30-second window.
 */
for (const who of ["patient", "doctor", "admin"] as const) {
  setup(`sign in as ${who}`, async ({ page }) => {
    setup.skip(
      who === "admin" && !ADMIN_TOTP_SECRET,
      "Set E2E_ADMIN_TOTP_SECRET to run admin journeys.",
    );
    await signIn(page, who);
    await page.context().storageState({ path: storageFor(who) });
  });
}

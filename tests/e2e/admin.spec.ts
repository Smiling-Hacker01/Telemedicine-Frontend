import { expect, test } from "@playwright/test";
import {
  ADMIN_TOTP_SECRET,
  expectAccessible,
  expectNoSidewaysScroll,
  settle,
  storageFor,
} from "./support";

test.describe("admin", () => {
  test.skip(
    !ADMIN_TOTP_SECRET,
    "Set E2E_ADMIN_TOTP_SECRET to the admin's authenticator secret.",
  );
  test.use({ storageState: storageFor("admin") });

  const pages = [
    "/admin",
    "/admin/users",
    "/admin/doctors",
    "/admin/verifications",
    "/admin/appointments",
    "/admin/payments",
    "/admin/disputes",
    "/admin/payouts",
    "/admin/reviews",
    "/admin/audit",
    "/admin/system",
    "/admin/security",
  ];
  for (const path of pages) {
    test(`${path} loads, fits the screen and is accessible`, async ({
      page,
    }) => {
      await page.goto(path);
      await settle(page);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText("This didn't load")).toHaveCount(0);
      await expectNoSidewaysScroll(page);
      await expectAccessible(page);
    });
  }

  test("audit filters live in the address", async ({ page }) => {
    await page.goto("/admin/audit");
    await settle(page);
    await page.getByLabel("Outcome").click();
    await page.getByRole("option", { name: "Failure" }).click();
    await expect(page).toHaveURL(/outcome=FAILURE/);
  });
});

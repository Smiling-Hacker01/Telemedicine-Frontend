import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSidewaysScroll,
  settle,
  storageFor,
} from "./support";

test.describe("patient", () => {
  test.use({ storageState: storageFor("patient") });

  for (const path of [
    "/patient",
    "/patient/appointments",
    "/patient/prescriptions",
    "/patient/payments",
    "/patient/reviews",
    "/patient/profile",
    "/settings",
    "/notifications",
  ]) {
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

  test("other areas send the patient home", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/patient$/);
    await page.goto("/doctor/schedule");
    await expect(page).toHaveURL(/\/patient$/);
  });

  /**
   * Books and pays for the first open time (needs PAYMENT_PROVIDER=mock and a
   * doctor with open times). Creates a real booking, so it runs only when asked.
   */
  test("books and pays for a consultation", async ({ page }) => {
    test.skip(
      !process.env.E2E_BOOKING,
      "Set E2E_BOOKING=1 to create a booking.",
    );
    await page.goto("/doctors");
    await settle(page);
    const profiles = await page
      .locator("main a[href^='/doctors/']")
      .evaluateAll((links) => [
        ...new Set(links.map((l) => l.getAttribute("href"))),
      ]);
    // The first doctor with an open time; times are toggle buttons under "Morning" etc.
    const time = page.locator("fieldset button[aria-pressed]").first();
    let found = false;
    for (const href of profiles) {
      await page.goto(href!);
      await settle(page);
      if ((await time.count()) > 0) {
        found = true;
        break;
      }
    }
    test.skip(!found, "No doctor has open times to book.");
    await time.click();
    await page.getByRole("button", { name: /continue/i }).click();
    await page.getByRole("button", { name: /book and pay/i }).click();
    await page.getByRole("button", { name: /^pay/i }).click();
    await page.getByRole("button", { name: /complete payment/i }).click();
    await expect(page).toHaveURL(
      /\/patient\/appointments\/[0-9a-f-]{36}\?paid=1/,
      { timeout: 30_000 },
    );
    await expect(page.getByText(/scheduled/i).first()).toBeVisible();
  });
});

import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSidewaysScroll,
  settle,
  storageFor,
} from "./support";

test.describe("doctor", () => {
  test.use({ storageState: storageFor("doctor") });

  for (const path of [
    "/doctor",
    "/doctor/schedule",
    "/doctor/appointments",
    "/doctor/earnings",
    "/doctor/profile",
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

  test("schedule switches between open times and weekly hours", async ({
    page,
  }) => {
    await page.goto("/doctor/schedule");
    await settle(page);
    await page.getByRole("tab", { name: "Weekly hours" }).click();
    await expect(page.getByText("Monday")).toBeVisible();
    await page.getByRole("tab", { name: "Open times" }).click();
    await expectAccessible(page);
  });
});

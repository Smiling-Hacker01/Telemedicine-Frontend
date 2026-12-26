import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoSidewaysScroll, settle } from "./support";

test.describe("visitors", () => {
  test("home page offers a way to find a doctor", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /find a doctor/i }).first(),
    ).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });

  test("doctor search lists doctors, and every profile opens", async ({
    page,
  }) => {
    await page.goto("/doctors");
    await settle(page);
    const profiles = await page
      .locator("main a[href^='/doctors/']")
      .evaluateAll((links) => [
        ...new Set(links.map((l) => l.getAttribute("href"))),
      ]);
    expect(profiles.length).toBeGreaterThan(0);
    await expectAccessible(page);
    // Every profile, not just the first: doctors without reviews or open times render differently.
    for (const href of profiles) {
      await page.goto(href!);
      await settle(page);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        /^Dr /,
      );
      await expectNoSidewaysScroll(page);
      await expectAccessible(page);
    }
  });

  test("private pages ask for sign-in and come back afterwards", async ({
    page,
  }) => {
    await page.goto("/patient/appointments?tab=past");
    await expect(page).toHaveURL(
      /\/sign-in\?returnTo=%2Fpatient%2Fappointments%3Ftab%3Dpast/,
    );
    await expectAccessible(page);
  });

  test("sign-in shows the backend's answer for a wrong password", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill("rahul.verma@example.com");
    await page.getByLabel("Password", { exact: true }).fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("auth pages are accessible", async ({ page }) => {
    for (const path of [
      "/sign-in",
      "/sign-up",
      "/forgot-password",
      "/prescriptions/check",
    ]) {
      await page.goto(path);
      await expectNoSidewaysScroll(page);
      await expectAccessible(page);
    }
  });
});

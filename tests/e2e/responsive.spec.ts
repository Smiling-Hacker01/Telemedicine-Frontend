import { test } from "@playwright/test";
import { expectNoSidewaysScroll, settle, storageFor } from "./support";

/** The widths the design was checked at; nothing may scroll sideways at any of them. */
const WIDTHS = [360, 390, 430, 768, 1024, 1440];

const AREAS = [
  { who: null, paths: ["/", "/doctors", "/sign-in"] },
  { who: "patient", paths: ["/patient", "/patient/appointments", "/settings"] },
  { who: "doctor", paths: ["/doctor", "/doctor/schedule", "/doctor/earnings"] },
] as const;

test.describe("responsive", () => {
  test.skip(
    () => test.info().project.name !== "desktop",
    "Widths are set per test; run once.",
  );

  for (const area of AREAS) {
    test(`${area.who ?? "visitor"} pages fit every width`, async ({
      browser,
    }) => {
      // Eighteen page loads in one test, the 3D home page among them.
      test.slow();
      const context = await browser.newContext(
        area.who ? { storageState: storageFor(area.who) } : {},
      );
      const page = await context.newPage();
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        for (const path of area.paths) {
          await page.goto(path);
          await settle(page);
          await test.step(`${path} at ${width}px`, () =>
            expectNoSidewaysScroll(page));
        }
      }
      await context.close();
    });
  }
});

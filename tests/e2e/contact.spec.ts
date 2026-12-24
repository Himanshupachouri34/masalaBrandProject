import { expect, test } from "@playwright/test";

// Needs the database running and seeded (npm run setup does both), because
// the details come from the sample site settings. Task 4.2: every field
// shows in every footer and on the contact page.

const FIELDS = [
  "phone",
  "whatsapp",
  "email",
  "hours",
  "legalName",
  "registeredAddress",
  "dispatchAddress",
  "fssaiLicence",
  "grievanceOfficerName",
  "grievanceOfficerDesignation",
  "grievanceOfficerEmail",
  "grievanceOfficerPhone",
];

for (const locale of ["en", "hi"] as const) {
  for (const path of ["", "/design-system", "/contact"]) {
    test(`footer shows every business detail on /${locale}${path}`, async ({ page }) => {
      await page.goto(`/${locale}${path}`);
      const footer = page.getByRole("contentinfo");
      for (const field of FIELDS) {
        await expect(footer.locator(`[data-field="${field}"] dd`)).not.toBeEmpty();
      }
      await expect(footer).toContainText("SAMPLE-Sample Officer");
      await expect(footer.getByTestId("fssai-logo-placeholder")).toBeVisible();
      await expect(footer.locator(`a[href="/${locale}/contact"]`)).toBeVisible();
    });
  }

  test(`contact page shows every business detail (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/contact`);
    const main = page.locator("main");
    for (const field of FIELDS) {
      await expect(main.locator(`[data-field="${field}"] dd`)).toContainText("SAMPLE-");
    }
    await expect(main.locator('a[href^="tel:"], a[href^="mailto:"]')).toHaveCount(0);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
}

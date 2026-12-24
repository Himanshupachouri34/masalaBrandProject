import { expect, test } from "@playwright/test";

// Needs the sample data: npm run db:seed.

test("lab reports are listed by product, newest first", async ({ page }) => {
  await page.goto("/en/lab-reports");
  const haldi = page.getByRole("region", { name: "SAMPLE-Haldi (Turmeric)" });
  await expect(haldi.getByRole("link")).toHaveText([/SAMPLE-HALDI-2612-01/, /SAMPLE-HALDI-2611-01/]);
  // Draft batches are not public.
  await expect(page.getByText("SAMPLE-MIRCH-2612-01")).toHaveCount(0);
});

test("the product page link shows one product's reports", async ({ page }) => {
  await page.goto("/en/lab-reports?product=sample-hing");
  await expect(page.getByRole("region")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /SAMPLE-HING-2612-01/ })).toBeVisible();
});

test("typing a batch code opens its page", async ({ page }) => {
  await page.goto("/en/lab-reports");
  await page.getByLabel("Batch code").fill("sample hing 2612 01");
  await page.getByRole("button", { name: "Open report" }).click();
  await expect(page).toHaveURL(/\/en\/batch\/SAMPLE-HING-2612-01$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("SAMPLE-HING-2612-01");
});

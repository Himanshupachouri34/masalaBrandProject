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
  await page.getByLabel("Batch code").fill("  sample-hing-2612-01 ");
  await page.getByRole("button", { name: "Open report" }).click();
  await expect(page).toHaveURL(/\/en\/batch\/SAMPLE-HING-2612-01$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("SAMPLE-HING-2612-01");
});

test("a code that breaks the format is rejected at the box", async ({ page }) => {
  await page.goto("/en/lab-reports");
  await page.getByLabel("Batch code").fill("sample hing");
  await page.getByRole("button", { name: "Open report" }).click();
  await expect(page).toHaveURL(/\/en\/lab-reports\?invalid=/);
  await expect(page.getByRole("alert")).toContainText("isn't a batch code");
  await expect(page.getByLabel("Batch code")).toHaveValue("sample hing");
});

test("a failed batch isn't listed, and looking it up says it isn't on sale", async ({ page }) => {
  await page.goto("/en/lab-reports");
  await expect(page.getByText("SAMPLE-DHANIYA-2612-01")).toHaveCount(0);
  await page.getByLabel("Batch code").fill("SAMPLE-DHANIYA-2612-01");
  await page.getByRole("button", { name: "Open report" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("is not on sale");
});

import { expect, test } from "@playwright/test";

// Needs the sample data: npm run db:seed.

test("QR address opens the batch page with its report and summary", async ({ page }) => {
  await page.goto("/batch/SAMPLE-HALDI-2612-01");
  await expect(page).toHaveURL(/\/(en|hi)\/batch\/SAMPLE-HALDI-2612-01$/);
  await page.goto("/en/batch/SAMPLE-HALDI-2612-01");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("SAMPLE-HALDI-2612-01");
  await expect(page.getByText("SAMPLE-Hathras, Uttar Pradesh").first()).toBeVisible();
  await expect(page.locator('p[lang="hi"]')).toContainText("कीटनाशक");
  await expect(page.locator('p[lang="en"]')).toContainText("Pesticide residues: within FSSAI limits");

  const report = await page.request.get("/api/batches/SAMPLE-HALDI-2612-01/report");
  expect(report.headers()["content-type"]).toBe("application/pdf");
});

test("a lower-case code from a hand-typed address still works", async ({ page }) => {
  await page.goto("/en/batch/sample-haldi-2612-01");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("SAMPLE-HALDI-2612-01");
});

test("unknown and draft batches show help and the WhatsApp link", async ({ page }) => {
  for (const code of ["SAMPLE-NOPE-0000", "SAMPLE-MIRCH-2612-01"]) {
    await page.goto(`/en/batch/${code}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(`couldn't find batch ${code}`);
    // The seed number is a sample, so the link goes to the local sample chat page (5.1), never wa.me.
    await expect(page.getByRole("link", { name: "Ask us on WhatsApp" })).toHaveAttribute(
      "href",
      /^\/en\/sample-whatsapp\?text=/,
    );
  }
  const draftReport = await page.request.get("/api/batches/SAMPLE-MIRCH-2612-01/report");
  expect(draftReport.status()).toBe(404);
});

test("a failed batch says it isn't on sale and shows no report", async ({ page }) => {
  await page.goto("/en/batch/SAMPLE-DHANIYA-2612-01");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("SAMPLE-DHANIYA-2612-01 is not on sale");
  await expect(page.getByRole("link", { name: "View the lab report (PDF)" })).toHaveCount(0);
  const report = await page.request.get("/api/batches/SAMPLE-DHANIYA-2612-01/report");
  expect(report.status()).toBe(404);
});

test("a code with spaces in the address is decoded, not shown as %20", async ({ page }) => {
  await page.goto("/en/batch/%20sample-haldi-2612-01%20");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("SAMPLE-HALDI-2612-01");
  await page.goto("/en/batch/sample%20haldi");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("couldn't find batch SAMPLE HALDI");
  await expect(page.getByRole("heading", { level: 1 })).not.toContainText("%20");
});

test("codes that break the format are rejected", async ({ page }) => {
  await page.goto("/en/batch/SAMPLE--HALDI");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("couldn't find batch");
});

test("Hindi batch page", async ({ page }) => {
  await page.goto("/hi/batch/SAMPLE-HING-2612-01");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("लैब रिपोर्ट");
});

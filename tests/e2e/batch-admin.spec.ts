import { expect, test } from "@playwright/test";

// Task 7.2: an admin creates a batch, uploads its report, sets its status
// and records a Failed reason, and each change shows on the batch page.
// Needs the database (seed data not required). Uses a unique code
// per run so it can be repeated.

const code = `SAMPLE-E2E-${Date.now().toString(36).toUpperCase()}`;
const pdf = {
  name: "report.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n"),
};

test.describe.configure({ mode: "serial" });

test("admin creates a ready batch with its report, and the batch page shows it", async ({ page }) => {
  await page.goto("/admin/batches/new");
  await page.getByLabel("Batch code").fill(code);
  await page.getByLabel("Product slug").fill("sample-haldi");
  await page.getByLabel("Product name (English)").fill("SAMPLE-Haldi (Turmeric)");
  await page.getByLabel("Product name (Hindi)").fill("SAMPLE-हल्दी");
  await page.getByLabel("Raw lot").fill("SAMPLE-LOT-E2E");
  await page.getByLabel("Supplier").fill("SAMPLE-Supplier E2E");
  await page.getByLabel("Origin (English)").fill("SAMPLE-Hathras");
  await page.getByLabel("Origin (Hindi)").fill("SAMPLE-हाथरस");
  await page.getByLabel("Grind date").fill("2026-12-01");
  await page.getByLabel("Pack date").fill("2026-12-02");
  await page.getByLabel("Best-before").fill("2027-12-01");
  await page.getByLabel("Pesticide residues").selectOption("WITHIN_LIMITS");
  await page.getByLabel("Ethylene oxide").selectOption("NOT_DETECTED");
  await page.getByLabel("Status").selectOption("READY_TO_SELL");

  // Without the report, ready to sell is refused.
  await page.getByRole("button", { name: "Save batch" }).click();
  await expect(page.getByText("Upload the NABL lab report PDF")).toBeVisible();

  await page.getByLabel("Report PDF").setInputFiles(pdf);
  await page.getByLabel("Status").selectOption("READY_TO_SELL");
  await page.getByRole("button", { name: "Save batch" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.goto(`/en/batch/${code}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(code);
});

test("marking it failed needs a reason, and the batch page then says it isn't on sale", async ({ page }) => {
  await page.goto(`/admin/batches/${code}`);
  await page.getByLabel("Status").selectOption("FAILED");
  await page.getByRole("button", { name: "Save batch" }).click();
  await expect(page.getByText("Say why this batch failed.")).toBeVisible();

  await page.getByLabel("Status").selectOption("FAILED");
  await page.getByLabel("Reason it failed").fill("SAMPLE-Retest pending");
  await page.getByRole("button", { name: "Save batch" }).click();
  await expect(page.getByText("Failed, not on sale:")).toBeVisible();

  await page.goto(`/en/batch/${code}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("is not on sale");
});

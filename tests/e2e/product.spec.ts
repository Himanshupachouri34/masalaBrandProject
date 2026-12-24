import { expect, test } from "@playwright/test";

// Needs the sample data: npm run db:seed.

test("product page shows price, MRP and price per 100 g from data", async ({ page }) => {
  await page.goto("/en/products/sample-haldi");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Haldi (Turmeric)");
  await expect(page.locator("[data-sample-tag]").first()).toBeVisible();
  await expect(page.getByTestId("price")).toContainText("₹69.00");
  await expect(page.getByTestId("per-100g")).toContainText("₹69.00 per 100 g");
});

test("changing the pack size updates the price per 100 g", async ({ page }) => {
  await page.goto("/en/products/sample-haldi");
  await page.getByText("200 g", { exact: true }).click();
  await expect(page.getByTestId("price")).toContainText("₹129.00");
  await expect(page.getByTestId("per-100g")).toContainText("₹65.00 per 100 g");
});

test("Add to cart stays in reach on a phone", async ({ page }) => {
  await page.goto("/en/products/sample-haldi");
  await page.mouse.wheel(0, 2000);
  await expect(page.getByRole("button", { name: "Add to cart" })).toBeInViewport();
});

test("unknown products show not found", async ({ page }) => {
  await page.goto("/en/products/not-a-product");
  await expect(page.getByText("could not be found")).toBeVisible();
});

test("label details block shows the pack's label data", async ({ page }) => {
  await page.goto("/en/products/sample-haldi");
  const block = page.getByRole("region", { name: "Label details" });
  await expect(block).toContainText("Ingredients");
  await expect(block).toContainText("FSSAI licence no.");
  await expect(block.getByRole("img", { name: "Vegetarian" })).toBeVisible();
  await expect(block.getByRole("table")).toContainText("Energy");
});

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

test("Add to cart stays in reach on a phone, however far the page scrolls", async ({ page }) => {
  await page.goto("/en/products/sample-haldi");
  const addToCart = page.getByRole("button", { name: "Add to cart" });
  for (const y of [400, 1200, 5000]) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await expect(addToCart).toBeInViewport({ ratio: 1 });
  }
});

test("Add to cart and the WhatsApp button don't overlap on a phone", async ({ page }) => {
  await page.goto("/en/products/sample-haldi");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const cart = await page.getByRole("button", { name: "Add to cart" }).boundingBox();
  const chat = await page.getByTestId("whatsapp-button").boundingBox();
  expect(cart && chat).toBeTruthy();
  if (cart && chat) expect(chat.y + chat.height).toBeLessThanOrEqual(cart.y);
});

test("the end of the page isn't hidden behind the Add to cart bar", async ({ page }) => {
  await page.goto("/en/products/sample-haldi");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const bar = await page.locator("[data-sticky-cart]").boundingBox();
  const lastLink = await page.getByRole("link", { name: "See this batch's lab report" }).boundingBox();
  expect(bar && lastLink).toBeTruthy();
  if (bar && lastLink) expect(lastLink.y + lastLink.height).toBeLessThanOrEqual(bar.y);
});

test("unknown products show not found", async ({ page }) => {
  await page.goto("/en/products/not-a-product");
  await expect(page.getByText("could not be found")).toBeVisible();
});

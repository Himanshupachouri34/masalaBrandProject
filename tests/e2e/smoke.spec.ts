import { expect, test } from "@playwright/test";

test("home page loads in English on a phone screen", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("SAMPLE");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("Hindi home page renders Devanagari text", async ({ page }) => {
  await page.goto("/hi");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("मसाला");
});

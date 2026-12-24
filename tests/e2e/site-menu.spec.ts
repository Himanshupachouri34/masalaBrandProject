import { expect, test } from "@playwright/test";

/**
 * Task 1.4 on a 360 px phone screen: the menu opens from the header, every
 * item is a 48 px tap target, and every item opens a working page.
 */
for (const locale of ["en", "hi"] as const) {
  test(`menu opens and every item opens a working page (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const openLabel = locale === "en" ? "Open menu" : "मेन्यू खोलें";
    await page.getByRole("button", { name: openLabel }).click();

    const menu = page.getByRole("dialog");
    await expect(menu).toBeVisible();
    const links = menu.getByRole("link");
    await expect(links).toHaveCount(6);

    const hrefs: string[] = [];
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);
      hrefs.push((await link.getAttribute("href")) ?? "");
    }

    for (const href of hrefs) {
      const response = await page.goto(href);
      expect(response?.status(), href).toBeLessThan(400);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });
}

test("tapping a menu item closes the menu and opens the page", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Our story" }).click();
  await expect(page).toHaveURL(/\/en\/our-story$/);
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("Escape closes the menu, and the button says whether it is open", async ({ page }) => {
  await page.goto("/en");
  const button = page.getByRole("button", { name: "Open menu" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("placeholder pages are kept out of search results", async ({ page }) => {
  for (const path of ["/en/shop", "/en/shop/hing", "/hi/our-story"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
});

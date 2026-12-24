import { expect, test } from "@playwright/test";

/** Task 6.3 on a 360 px phone screen. */

test("the switch at the top opens the same page in Hindi and remembers the choice", async ({
  page,
  context,
}) => {
  await page.goto("/en/contact");
  await page.getByRole("banner").locator('a[hreflang="hi"]').click();
  await expect(page).toHaveURL(/\/hi\/contact$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");

  const cookie = (await context.cookies()).find((c) => c.name === "NEXT_LOCALE");
  expect(cookie?.value).toBe("hi");
  // Kept for about a year, not only until the browser closes.
  expect(cookie?.expires ?? 0).toBeGreaterThan(Date.now() / 1000 + 300 * 24 * 60 * 60);

  // A later visit to the bare address opens in Hindi.
  await page.goto("/");
  await expect(page).toHaveURL(/\/hi$/);

  // Switching back is remembered too.
  await page.getByRole("banner").locator('a[hreflang="en"]').click();
  await expect(page).toHaveURL(/\/en$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
});

test("pages are marked for search engines by language", async ({ page }) => {
  await page.goto("/hi/contact");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/hi\/contact$/);
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/en\/contact$/);
  await expect(page.locator('link[rel="alternate"][hreflang="hi"]')).toHaveAttribute("href", /\/hi\/contact$/);
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute("href", /\/contact$/);
});

import { expect, test, type Page } from "@playwright/test";

/**
 * F2 acceptance checks, on the 360 px phone screen from playwright.config.ts:
 * - nothing overflows sideways,
 * - every visible link and button is at least 48 x 48 px,
 * - Hindi text renders without a layout jump.
 */

const LOCALES = ["en", "hi"] as const;
const TAP_TARGET_PX = 48;

async function tapTargetsTooSmall(page: Page) {
  return page.evaluate((min) => {
    const small: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>("a[href], button")) {
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      // Skip things that aren't on screen, such as the skip link before it has focus.
      if (style.visibility === "hidden" || box.width <= 1 || box.height <= 1) continue;
      // A product card's stretched link covers the whole card, so measure its tap area (the ::after).
      const tapArea = getComputedStyle(el, "::after").position === "absolute"
        ? (el.closest("article") ?? el).getBoundingClientRect()
        : box;
      if (tapArea.width < min || tapArea.height < min) {
        small.push(`${el.tagName} "${el.textContent?.trim()}" ${Math.round(tapArea.width)}x${Math.round(tapArea.height)}`);
      }
    }
    return small;
  }, TAP_TARGET_PX);
}

for (const locale of LOCALES) {
  test.describe(`design system page (${locale})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/${locale}/design-system`);
    });

    test("fits a 360 px screen without sideways scrolling", async ({ page }) => {
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(clientWidth).toBe(360);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });

    test("every link and button is at least 48 x 48 px", async ({ page }) => {
      expect(await tapTargetsTooSmall(page)).toEqual([]);
    });

    test("header shows the brand, and the switch opens the same page in the other language", async ({
      page,
    }) => {
      const other = locale === "en" ? "hi" : "en";
      const header = page.getByRole("banner");
      await expect(header).toContainText("SAMPLE-");
      await header.locator(`a[hreflang="${other}"]`).click();
      await expect(page).toHaveURL(new RegExp(`/${other}/design-system$`));
      await expect(page.locator("html")).toHaveAttribute("lang", other);
    });

    test("sample values carry the Sample tag", async ({ page }) => {
      const tag = locale === "en" ? "Sample" : "नमूना";
      await expect(page.getByRole("contentinfo")).toContainText(tag);
      await expect(page.getByRole("article").first()).toContainText(tag);
    });
  });
}

test("Hindi page has no layout shift while fonts load", async ({ page }) => {
  await page.goto("/hi/design-system");
  await page.evaluate(() => document.fonts.ready);
  // Give late font swaps a moment to show up.
  await page.waitForTimeout(500);
  const shift = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) {
            if (!entry.hadRecentInput) total += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(total), 100);
      }),
  );
  expect(shift).toBeLessThan(0.01);
});

import { expect, test } from "@playwright/test";

// Needs the seeded local database (npm run setup), which holds the sample
// WhatsApp number. Task 5.1.
test.describe("WhatsApp button", () => {
  for (const path of ["/en", "/hi"]) {
    test(`shows on ${path} with a wa.me link and a large tap target`, async ({ page }) => {
      await page.goto(path);
      const button = page.getByTestId("whatsapp-button");
      await expect(button).toBeVisible();
      await expect(button).toHaveAttribute("href", /^https:\/\/wa\.me\/\d{10,15}\?text=/);
      await expect(button).toHaveAttribute("target", "_blank");
      const box = await button.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(48);
    });
  }

  test("fills in the page name on tap", async ({ page, context }) => {
    // Stop the tap from leaving for WhatsApp; we only check the link it builds.
    await context.route("https://wa.me/**", (route) => route.abort());
    await page.goto("/en");
    await page.evaluate(() => {
      document.title = "SAMPLE-Haldi (Turmeric) | SAMPLE-Masala Co.";
    });
    const button = page.getByTestId("whatsapp-button");
    const popup = page.waitForEvent("popup");
    await button.click();
    await popup;
    const href = await button.getAttribute("href");
    const text = new URL(href!).searchParams.get("text");
    expect(text).toContain("SAMPLE-Haldi (Turmeric)");
    expect(text).toContain("/en");
  });

  test("loads no third-party chat script", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.hostname !== "localhost") external.push(request.url());
    });
    await page.goto("/en");
    await page.waitForLoadState("networkidle");
    expect(external).toEqual([]);
  });
});

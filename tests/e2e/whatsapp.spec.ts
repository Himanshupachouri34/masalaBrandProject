import { expect, test } from "@playwright/test";

// Needs the seeded local database (npm run setup). The seed's WhatsApp
// number is a SAMPLE- placeholder, so the button opens the local sample
// page instead of WhatsApp. Task 5.1.
test.describe("WhatsApp button", () => {
  for (const path of ["/en", "/hi"]) {
    test(`shows on ${path} with a large tap target and never links a sample number to wa.me`, async ({
      page,
    }) => {
      await page.goto(path);
      const button = page.getByTestId("whatsapp-button");
      await expect(button).toBeVisible();
      await expect(button).toHaveAttribute("data-sample", "true");
      await expect(button).toHaveAttribute("href", new RegExp(`^${path}/sample-whatsapp\\?text=`));
      expect(await button.getAttribute("href")).not.toContain("wa.me");
      const box = await button.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(48);
    });
  }

  test("fills in the page name on tap and shows the message", async ({ page }) => {
    await page.goto("/en");
    await page.evaluate(() => {
      document.title = "SAMPLE-Haldi (Turmeric) | SAMPLE-Masala Co.";
    });
    await page.getByTestId("whatsapp-button").click();
    await expect(page).toHaveURL(/\/en\/sample-whatsapp\?text=/);
    const message = page.getByTestId("sample-whatsapp-message");
    await expect(message).toContainText("SAMPLE-Haldi (Turmeric)");
    await expect(message).toContainText("/en");
  });

  test("logs one whatsapp_clicked event locally per tap and sends nothing out (10.1)", async ({ page }) => {
    const events: string[] = [];
    const external: string[] = [];
    page.on("console", (message) => {
      if (message.text().startsWith("[analytics]")) events.push(message.text());
    });
    page.on("request", (request) => {
      if (new URL(request.url()).hostname !== "localhost") external.push(request.url());
    });
    await page.goto("/en");
    await page.getByTestId("whatsapp-button").click();
    await expect(page).toHaveURL(/\/en\/sample-whatsapp\?text=/);
    await expect.poll(() => events.length).toBe(1);
    expect(events[0]).toContain("whatsapp_clicked");
    expect(external).toEqual([]);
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

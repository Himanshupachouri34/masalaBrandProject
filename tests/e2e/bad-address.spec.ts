import { expect, test } from "@playwright/test";

test("a malformed escape in a shop address shows the 404 page, not a 500", async ({ page }) => {
  for (const path of ["/en/batch/%E0%A4%A", "/hi/batch/%E0%A4%A", "/batch/%E0%A4%A"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
  }
});

test("a malformed escape in an API address is a 404", async ({ request }) => {
  const response = await request.get("/api/batches/%E0%A4%A/report");
  expect(response.status()).toBe(404);
});

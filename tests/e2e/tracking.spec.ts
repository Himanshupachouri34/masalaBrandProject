import { expect, test } from "@playwright/test";

// Needs the seeded local database (npm run setup or npm run db:seed),
// which books the SAMPLE tracking orders with the mock courier. Task 5.3.
test.describe("order tracking page", () => {
  test("shows a delivered sample order with the courier link", async ({ page }) => {
    await page.goto("/en/track");
    await page.getByLabel("Order number").fill("SAMPLE-ORD-1005");
    await page.getByLabel("Phone number").fill("0000000005");
    await page.getByRole("button", { name: "Track order" }).click();
    await expect(page.getByTestId("tracking-stage")).toHaveText("Delivered");
    await expect(page.getByRole("link", { name: "Open the courier's tracking page" })).toHaveAttribute(
      "href",
      /\/api\/mock-courier\/track\/SAMPLE-AWB-0000001005$/,
    );
  });

  test("shows a returned order", async ({ page }) => {
    await page.goto("/en/track");
    await page.getByLabel("Order number").fill("SAMPLE-ORD-1006");
    await page.getByLabel("Phone number").fill("0000000006");
    await page.getByRole("button", { name: "Track order" }).click();
    await expect(page.getByTestId("tracking-stage")).toHaveText("Returned to us");
  });

  test("doesn't say whether the order or the phone was wrong", async ({ page }) => {
    await page.goto("/en/track");
    await page.getByLabel("Order number").fill("SAMPLE-ORD-1001");
    await page.getByLabel("Phone number").fill("9999999999");
    await page.getByRole("button", { name: "Track order" }).click();
    await expect(page.getByRole("alert")).toContainText("couldn't find an order");
  });

  test("works in Hindi", async ({ page }) => {
    await page.goto("/hi/track");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("अपना ऑर्डर ट्रैक करें");
  });
});

import { expect, test } from "@playwright/test";

// Needs the database running and seeded (npm run setup does both), because
// the contact comes from the sample site settings.
//
// The notice sits in the checkout form (task 2.4), which shows once the cart
// holds something, so each test puts one item in the browser cart first.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("masala-cart-v1", JSON.stringify([{ skuId: "TEST-ANY-ITEM", quantity: 1 }]));
  });
});

for (const locale of ["en", "hi"] as const) {
  test(`privacy notice links to the privacy page and names a contact (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/checkout`);

    const notice = page.getByRole("region");
    await expect(notice).toBeVisible();
    await expect(notice.locator(`a[href="/${locale}/privacy"]`)).toBeVisible();
    // The privacy contact is the grievance officer from the footer (task 4.2).
    await expect(notice).toContainText("SAMPLE-Sample Officer");
    await expect(notice).toContainText("SAMPLE-grievance@sample.invalid");
    await expect(notice.locator('a[href^="mailto:"]')).toHaveCount(0);
  });
}

test("no box on the checkout is pre-ticked, and the customer can opt in", async ({ page }) => {
  await page.goto("/en/checkout");

  const boxes = page.getByRole("checkbox");
  await expect(boxes).toHaveCount(1);
  await expect(boxes.first()).not.toBeChecked();

  await page.getByText("Send me occasional offers and news").click();
  await expect(boxes.first()).toBeChecked();
});

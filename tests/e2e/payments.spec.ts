import { expect, type Page, test } from "@playwright/test";

/**
 * Task 2.3: test-mode payments, with the mock gateway (PAYMENT_PROVIDER="mock",
 * the default). Needs Postgres running and migrated (npm run setup).
 *
 * These run one after another, because each test pays for the newest order.
 */
test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok(), "Postgres is not running: start it with npm run services:up");
});

async function createOrder(page: Page): Promise<string> {
  await page.goto("/admin/orders");
  await page.getByRole("button", { name: "Create a test order" }).click();
  const row = page.getByTestId("order-row").first();
  await expect(row).toHaveAttribute("data-status", "pending");
  return (await row.getAttribute("data-reference"))!;
}

function rowFor(page: Page, reference: string) {
  return page.locator(`[data-testid="order-row"][data-reference="${reference}"]`);
}

async function payWithMock(page: Page, reference: string, method: string, outcome: "success" | "failure") {
  await page.goto("/admin/orders");
  await rowFor(page, reference).getByRole("link", { name: "Open pay page" }).click();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  const mock = page.getByTestId("mock-checkout");
  await mock.getByRole("radio", { name: method }).check();
  await mock
    .getByRole("button", { name: outcome === "success" ? "Pay (test success)" : "Fail (test failure)" })
    .click();
  await expect(page).toHaveURL(/\/result$/);
}

const METHODS = [
  { label: "UPI app on this phone", listed: "UPI app" },
  { label: "UPI QR code", listed: "UPI QR" },
  { label: "Debit or credit card", listed: "Card" },
  { label: "Net banking", listed: "Net banking" },
];

for (const method of METHODS) {
  test(`pays by ${method.listed} and the order list shows it paid`, async ({ page }) => {
    const reference = await createOrder(page);
    await payWithMock(page, reference, method.label, "success");
    await expect(page.getByTestId("pay-result")).toHaveAttribute("data-status", "paid");

    await page.goto("/admin/orders");
    const row = rowFor(page, reference);
    await expect(row).toHaveAttribute("data-status", "paid");
    await expect(row).toContainText("Paid");
    await expect(row).toContainText(method.listed);
  });
}

test("a failed payment shows clearly, and a retry can still pay", async ({ page }) => {
  const reference = await createOrder(page);
  await payWithMock(page, reference, "Debit or credit card", "failure");

  const result = page.getByTestId("pay-result");
  await expect(result).toHaveAttribute("data-status", "failed");
  await expect(result).toContainText("Reason:");

  await page.goto("/admin/orders");
  const row = rowFor(page, reference);
  await expect(row).toHaveAttribute("data-status", "failed");
  await expect(row).toContainText("Payment failed");
  await expect(row).toContainText("Reason:");

  await payWithMock(page, reference, "UPI app on this phone", "success");
  await expect(page.getByTestId("pay-result")).toHaveAttribute("data-status", "paid");
  await page.goto("/admin/orders");
  await expect(rowFor(page, reference)).toContainText("2 attempts");
});

test("a paid order can be refunded and shows as refunded", async ({ page }) => {
  const reference = await createOrder(page);
  await payWithMock(page, reference, "Net banking", "success");

  await page.goto("/admin/orders");
  page.once("dialog", (dialog) => dialog.accept());
  await rowFor(page, reference).getByRole("button", { name: "Refund" }).click();
  await expect(rowFor(page, reference)).toHaveAttribute("data-status", "refunded");
  await expect(rowFor(page, reference)).toContainText("Refunded");
});

test("the pay page works in Hindi", async ({ page }) => {
  const reference = await createOrder(page);
  await page.goto("/admin/orders");
  const href = await rowFor(page, reference).getByRole("link", { name: "Open pay page" }).getAttribute("href");
  await page.goto(href!.replace("/en/", "/hi/"));
  await expect(page.getByRole("heading", { level: 1 })).toContainText("भुगतान");
  await expect(page.getByRole("button", { name: /का भुगतान करें/ })).toBeVisible();
});

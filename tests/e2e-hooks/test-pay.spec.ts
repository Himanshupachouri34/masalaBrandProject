import { expect, type APIRequestContext, type Page, test } from "@playwright/test";

/**
 * Uses POST /api/test/pay (E2E_TEST_HOOKS=1, development server only).
 * Run with: npm run test:e2e:hooks. Needs Postgres running and migrated.
 */

test.beforeAll(async ({ request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok(), "Postgres is not running: start it with npm run services:up");
});

/** Creates a sample order in /admin/orders and returns its id and reference. */
async function createOrder(page: Page): Promise<{ id: string; reference: string }> {
  await page.goto("/admin/orders");
  await page.getByRole("button", { name: "Create a test order" }).click();
  const row = page.getByTestId("order-row").first();
  await expect(row).toHaveAttribute("data-status", "pending");
  const href = await row.getByRole("link", { name: "Open pay page" }).getAttribute("href");
  return { id: href!.split("/").pop()!, reference: (await row.getAttribute("data-reference"))! };
}

async function testPay(request: APIRequestContext, orderId: string, outcome: "success" | "fail" | "abandon") {
  const response = await request.post("/api/test/pay", { data: { orderId, outcome } });
  expect(response.ok()).toBe(true);
  return (await response.json()) as { orderStatus: string; failureReason: string | null };
}

for (const [outcome, status] of [
  ["success", "paid"],
  ["fail", "failed"],
  ["abandon", "pending"],
] as const) {
  test(`test pay "${outcome}" leaves the order ${status}`, async ({ page, request }) => {
    const order = await createOrder(page);
    const result = await testPay(request, order.id, outcome);
    expect(result.orderStatus).toBe(status);

    await page.goto("/admin/orders");
    await expect(
      page.locator(`[data-testid="order-row"][data-reference="${order.reference}"]`),
    ).toHaveAttribute("data-status", status);
  });
}

test("a failed test payment can be paid on retry", async ({ page, request }) => {
  const order = await createOrder(page);
  expect((await testPay(request, order.id, "fail")).orderStatus).toBe("failed");
  expect((await testPay(request, order.id, "success")).orderStatus).toBe("paid");
});

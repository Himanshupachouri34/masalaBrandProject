import type { MockMethod } from "./mock";
import type { ConfirmResult, StartedPayment } from "./service";

/**
 * POST /api/test/pay (browser tests only, behind E2E_TEST_HOOKS). Pays,
 * fails or abandons an order through exactly the steps a shopper's payment
 * takes: startPayment, the mock gateway records the outcome, then
 * confirmPayment reads it back and does everything a real result does
 * (status, reminder, invoice, stock).
 */

export type TestOutcome = "success" | "fail" | "abandon";

export interface TestPayInput {
  orderId: string;
  outcome: TestOutcome;
  /** Defaults to UPI on this phone, the first method on the pay page. */
  method?: MockMethod;
}

export interface TestPayDeps {
  provider: "mock" | "razorpay";
  startPayment(orderId: string): Promise<StartedPayment>;
  simulate(providerOrderId: string, method: MockMethod, outcome: "success" | "failure"): Promise<void>;
  confirmPayment(input: { orderId: string; providerOrderId: string }): Promise<ConfirmResult>;
}

export class TestPayError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TestPayError";
  }
}

export async function runTestPayment(input: TestPayInput, deps: TestPayDeps): Promise<ConfirmResult> {
  if (deps.provider !== "mock") {
    throw new TestPayError('The test pay route needs PAYMENT_PROVIDER="mock"');
  }
  const started = await deps.startPayment(input.orderId);
  if (input.outcome !== "abandon") {
    await deps.simulate(
      started.providerOrderId,
      input.method ?? "upi_intent",
      input.outcome === "success" ? "success" : "failure",
    );
  }
  // "abandon": the checkout closed with no result, so the gateway reports pending.
  return deps.confirmPayment({ orderId: input.orderId, providerOrderId: started.providerOrderId });
}

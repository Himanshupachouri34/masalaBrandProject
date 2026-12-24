import { connection } from "next/server";
import { z } from "zod";
import { testHooksEnabled } from "@/lib/clock";
import { getEnv } from "@/lib/env";
import { getPaymentGateway } from "@/lib/payments";
import { MOCK_METHODS } from "@/lib/payments/mock";
import { confirmPayment, startPayment } from "@/lib/payments/service";
import { runTestPayment, TestPayError } from "@/lib/payments/test-pay";
import { badRequest, paymentErrorResponse } from "../../payments/errors";

const body = z.object({
  orderId: z.string().min(1).max(64),
  outcome: z.enum(["success", "fail", "abandon"]),
  method: z.enum(MOCK_METHODS).optional(),
});

// POST /api/test/pay: browser tests only. Exists only while
// E2E_TEST_HOOKS="1" and NODE_ENV isn't "production"; otherwise it is a 404.
export async function POST(request: Request) {
  await connection();
  if (!testHooksEnabled(getEnv())) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return badRequest('orderId and outcome ("success", "fail" or "abandon") are required');
  }

  const gateway = getPaymentGateway();
  try {
    const result = await runTestPayment(parsed.data, {
      provider: gateway.provider,
      startPayment,
      simulate: (providerOrderId, method, outcome) => {
        if (gateway.provider !== "mock") throw new TestPayError("Mock gateway only");
        return gateway.simulate(providerOrderId, method, outcome);
      },
      confirmPayment,
    });
    return Response.json({
      orderStatus: result.order,
      paymentStatus: result.payment,
      reference: result.reference,
      failureReason: result.failureReason,
    });
  } catch (error) {
    if (error instanceof TestPayError) {
      return Response.json({ error: "test_hook_unavailable", message: error.message }, { status: 409 });
    }
    return paymentErrorResponse(error);
  }
}

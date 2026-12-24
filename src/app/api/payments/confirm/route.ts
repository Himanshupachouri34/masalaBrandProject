import { connection } from "next/server";
import { z } from "zod";
import { confirmPayment } from "@/lib/payments/service";
import { badRequest, paymentErrorResponse } from "../errors";

const body = z.object({
  orderId: z.string().min(1).max(64),
  providerOrderId: z.string().min(1).max(64),
  locale: z.enum(["en", "hi"]).optional(),
  razorpayPaymentId: z.string().max(64).optional(),
  razorpaySignature: z.string().max(128).optional(),
});

// POST /api/payments/confirm: called when the checkout closes. The server asks
// the gateway how the payment went and records it on the order.
export async function POST(request: Request) {
  await connection();
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return badRequest("orderId and providerOrderId are required");
  }
  try {
    const result = await confirmPayment(parsed.data);
    return Response.json({
      orderStatus: result.order,
      paymentStatus: result.payment,
      reference: result.reference,
      failureReason: result.failureReason,
    });
  } catch (error) {
    return paymentErrorResponse(error);
  }
}

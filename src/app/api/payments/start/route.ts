import { connection } from "next/server";
import { z } from "zod";
import { startPayment } from "@/lib/payments/service";
import { badRequest, paymentErrorResponse } from "../errors";

const body = z.object({ orderId: z.string().min(1).max(64) });

// POST /api/payments/start: opens a payment attempt for an order.
export async function POST(request: Request) {
  await connection();
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return badRequest("orderId is required");
  }
  try {
    return Response.json(await startPayment(parsed.data.orderId));
  } catch (error) {
    return paymentErrorResponse(error);
  }
}

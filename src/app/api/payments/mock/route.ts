import { connection } from "next/server";
import { z } from "zod";
import { getPaymentGateway } from "@/lib/payments";
import { MOCK_METHODS } from "@/lib/payments/mock";
import { badRequest } from "../errors";

const body = z.object({
  providerOrderId: z.string().min(1).max(64),
  method: z.enum(MOCK_METHODS),
  outcome: z.enum(["success", "failure"]),
});

// POST /api/payments/mock: the mock checkout panel reports the tester's
// choice here. Only exists while PAYMENT_PROVIDER is "mock".
export async function POST(request: Request) {
  await connection();
  const gateway = getPaymentGateway();
  if (gateway.provider !== "mock") {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return badRequest("providerOrderId, method and outcome are required");
  }
  try {
    await gateway.simulate(parsed.data.providerOrderId, parsed.data.method, parsed.data.outcome);
  } catch {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}

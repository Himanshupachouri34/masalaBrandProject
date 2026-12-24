import { PaymentFlowError } from "@/lib/payments/service";

const STATUS_FOR_CODE: Record<PaymentFlowError["code"], number> = {
  not_found: 404,
  not_payable: 409,
  not_refundable: 409,
  bad_signature: 400,
  sold_out: 409,
};

/** Turns a payment error into a JSON response without leaking internals. */
export function paymentErrorResponse(error: unknown): Response {
  if (error instanceof PaymentFlowError) {
    return Response.json({ error: error.code, message: error.message }, { status: STATUS_FOR_CODE[error.code] });
  }
  console.error("Payment request failed", error);
  return Response.json(
    { error: "gateway_error", message: "The payment gateway could not be reached. Please try again." },
    { status: 502 },
  );
}

export function badRequest(message: string): Response {
  return Response.json({ error: "bad_request", message }, { status: 400 });
}

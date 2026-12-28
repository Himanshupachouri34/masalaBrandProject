import type { GatewayPaymentResult } from "./types";

/** Matches the enums in prisma/schema.prisma. */
export type OrderStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentStatus = "created" | "captured" | "refunding" | "failed" | "refunded";

export interface StatusChange {
  order: OrderStatus;
  payment: PaymentStatus;
  /** True when this result turned the order into a failed one (task 2.8 sends its reminder on this). */
  becameFailed: boolean;
  /** True when this result turned the order into a paid one (task 2.5 issues the invoice on this). */
  becamePaid: boolean;
}

/**
 * Decides an order's and a payment attempt's new status from what the
 * gateway reported. Rules:
 * - A paid order never goes back to failed because an older or extra
 *   attempt failed.
 * - A refunded order stays refunded.
 * - A failed order can still become paid when the customer tries again.
 * - "pending" changes nothing.
 * - While a refund is under way ("refunding"), only the gateway's
 *   "refunded" moves the payment on; refundOrder() finishes it.
 */
export function applyGatewayResult(
  current: { order: OrderStatus; payment: PaymentStatus },
  result: Pick<GatewayPaymentResult, "status">,
): StatusChange {
  const unchanged = { ...current, becameFailed: false, becamePaid: false };

  switch (result.status) {
    case "pending":
      return unchanged;

    case "captured":
      if (current.order === "refunded" || current.payment === "refunded" || current.payment === "refunding") {
        return unchanged;
      }
      return {
        order: "paid",
        payment: "captured",
        becameFailed: false,
        becamePaid: current.order !== "paid",
      };

    case "failed":
      if (current.payment === "captured" || current.payment === "refunding" || current.payment === "refunded") {
        return unchanged; // this attempt already succeeded; ignore a late failure
      }
      return {
        order: current.order === "pending" || current.order === "failed" ? "failed" : current.order,
        payment: "failed",
        becameFailed: current.order === "pending",
        becamePaid: false,
      };

    case "refunded":
      return {
        order: current.payment === "captured" ||
          current.payment === "refunding" ||
          current.payment === "refunded" ||
          current.order === "paid"
          ? "refunded"
          : current.order,
        payment: "refunded",
        becameFailed: false,
        becamePaid: false,
      };
  }
}

/** Whether an order can be paid (again) from the pay page. */
export function canStartPayment(status: OrderStatus): boolean {
  return status === "pending" || status === "failed";
}

/** Whether an order can be refunded from the admin order list. */
export function canRefund(status: OrderStatus): boolean {
  return status === "paid";
}

/** ORD-000042 for order number 42. */
export function orderReference(number: number): string {
  return `ORD-${String(number).padStart(6, "0")}`;
}

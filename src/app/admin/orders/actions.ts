"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/admin/session";
import { createTestOrder, PaymentFlowError, refundOrder } from "@/lib/payments/service";

// Both actions check the admin session first: Server Actions can be called
// by a direct POST, not only from the admin forms.

export interface ActionState {
  error: string | null;
}

export async function refundOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const orderId = formData.get("orderId");
  if (typeof orderId !== "string" || !orderId) {
    return { error: "Missing order" };
  }
  try {
    await refundOrder(orderId);
  } catch (error) {
    return {
      error: error instanceof PaymentFlowError ? error.message : "The gateway refused the refund",
    };
  }
  refresh();
  return { error: null };
}

export async function createTestOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const rupees = Number(formData.get("amountRupees"));
  const paise = Math.round(rupees * 100);
  try {
    const email = formData.get("customerEmail");
    await createTestOrder({
      amountPaise: paise,
      customerEmail: typeof email === "string" ? email : null,
    });
  } catch (error) {
    return { error: error instanceof RangeError ? error.message : "Could not create the order" };
  }
  refresh();
  return { error: null };
}

"use server";

import { refresh } from "next/cache";
import { DispatchError, dispatchOrder } from "@/lib/order-emails";
import { createTestOrder, PaymentFlowError, refundOrder } from "@/lib/payments/service";

// Admin has no sign-in yet; F3 adds it and these actions must sit behind it.
// Until then the dummy build only runs on a laptop with test-mode payments.

export interface ActionState {
  error: string | null;
}

export async function refundOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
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

/** Books a paid order with the courier and emails the customer (task 5.4). */
export async function dispatchOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const orderId = formData.get("orderId");
  if (typeof orderId !== "string" || !orderId) {
    return { error: "Missing order" };
  }
  try {
    await dispatchOrder(orderId);
  } catch (error) {
    return { error: error instanceof DispatchError ? error.message : "Could not dispatch the order" };
  }
  refresh();
  return { error: null };
}

import { getPrisma } from "@/lib/db/prisma";
import { getEnv } from "@/lib/env";
import { routing, type Locale } from "@/i18n/routing";
import { invoicePaidOrder } from "@/lib/invoice";
import { invoiceIfPaid, type InvoiceStep } from "@/lib/invoice/from-order";
import {
  remindAboutFailedPayment,
  type FailedPaymentEvent,
  type ReminderResult,
} from "@/lib/reminders";
import { getPaymentGateway } from "./index";
import { verifyCheckoutSignature } from "./razorpay";
import {
  applyGatewayResult,
  canRefund,
  canStartPayment,
  orderReference,
  type OrderStatus,
  type StatusChange,
} from "./status";
import type { GatewayRefund, PaymentProvider } from "./types";

/**
 * Checkout's payment steps, shared by the API routes and the admin screens.
 * The browser only ever says "I'm done"; the server then asks the gateway
 * what really happened and records that.
 */

export class PaymentFlowError extends Error {
  constructor(
    message: string,
    readonly code: "not_found" | "not_payable" | "not_refundable" | "bad_signature",
  ) {
    super(message);
    this.name = "PaymentFlowError";
  }
}

export interface StartedPayment {
  provider: PaymentProvider;
  providerOrderId: string;
  amountPaise: number;
  currency: "INR";
  reference: string;
  /** Razorpay Checkout's public key id; null for the mock gateway. */
  keyId: string | null;
}

/** Opens a new payment attempt for an order that is pending or failed. */
export async function startPayment(orderId: string): Promise<StartedPayment> {
  const prisma = getPrisma();
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw new PaymentFlowError("Order not found", "not_found");
  }
  if (!canStartPayment(order.status)) {
    throw new PaymentFlowError(`Order is already ${order.status}`, "not_payable");
  }

  const gateway = getPaymentGateway();
  const reference = orderReference(order.number);
  const gatewayOrder = await gateway.createOrder({
    amountPaise: order.amountPaise,
    receipt: reference,
  });
  await prisma.payment.create({
    data: {
      orderId: order.id,
      provider: gateway.provider,
      providerOrderId: gatewayOrder.providerOrderId,
      amountPaise: gatewayOrder.amountPaise,
    },
  });

  return {
    provider: gateway.provider,
    providerOrderId: gatewayOrder.providerOrderId,
    amountPaise: gatewayOrder.amountPaise,
    currency: "INR",
    reference,
    keyId: gateway.provider === "razorpay" ? gateway.publicKeyId : null,
  };
}

export interface ConfirmInput {
  orderId: string;
  providerOrderId: string;
  /** Language of the pay page, kept on the order for emails. */
  locale?: Locale;
  /** Sent by Razorpay Checkout's success handler only. */
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}

export interface ConfirmResult extends StatusChange {
  reference: string;
  failureReason: string | null;
  /** What the failed-payment reminder (2.8) did, or null when nothing failed. */
  reminder: ReminderResult | { status: "error" } | null;
  /** What the GST invoice (2.5) did, or null when the order didn't just become paid. */
  invoice: InvoiceStep | null;
}

/** Reminder links fall back to this until the cart (2.1) issues real tokens. */
const SAMPLE_CART_TOKEN = "SAMPLE-no-cart-yet";

function orderLocale(value: string): Locale {
  return (routing.locales as readonly string[]).includes(value) ? (value as Locale) : routing.defaultLocale;
}

/** What the failed-payment reminder (2.8) needs to know about an order. */
export function failedPaymentReminderEvent(order: {
  id: string;
  number: number;
  customerEmail: string | null;
  customerName: string | null;
  cartToken: string | null;
  amountPaise: number;
  locale: string;
}): FailedPaymentEvent {
  return {
    orderId: order.id,
    orderNumber: orderReference(order.number),
    customerEmail: order.customerEmail,
    customerName: order.customerName,
    cartToken: order.cartToken ?? SAMPLE_CART_TOKEN,
    amountPaise: order.amountPaise,
    locale: orderLocale(order.locale),
  };
}

/**
 * Records how a payment attempt ended. Called after the checkout closes,
 * whether it succeeded, failed or was dismissed.
 */
export async function confirmPayment(input: ConfirmInput): Promise<ConfirmResult> {
  const prisma = getPrisma();
  const payment = await prisma.payment.findUnique({
    where: { providerOrderId: input.providerOrderId },
    include: { order: true },
  });
  if (!payment || payment.orderId !== input.orderId) {
    throw new PaymentFlowError("Payment not found for this order", "not_found");
  }

  // Razorpay's success handler hands over a signature; a wrong one means the
  // browser's message was not from Razorpay, so it is refused outright.
  if (payment.provider === "razorpay" && (input.razorpayPaymentId || input.razorpaySignature)) {
    const ok =
      !!input.razorpayPaymentId &&
      !!input.razorpaySignature &&
      verifyCheckoutSignature({
        providerOrderId: payment.providerOrderId,
        providerPaymentId: input.razorpayPaymentId,
        signature: input.razorpaySignature,
        keySecret: getEnv().RAZORPAY_KEY_SECRET,
      });
    if (!ok) {
      throw new PaymentFlowError("Payment signature does not match", "bad_signature");
    }
  }

  const result = await getPaymentGateway().getOrderPayment(payment.providerOrderId, {
    amountPaise: payment.amountPaise,
    currency: "INR",
  });
  let change = applyGatewayResult(
    { order: payment.order.status, payment: payment.status },
    result,
  );

  // Write only if nobody changed this payment since it was read above. A
  // refund that started in between (captured -> refunding) must not be
  // undone by this write putting "captured" back.
  const applied = await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: payment.status },
      data: {
        status: change.payment,
        providerPaymentId: result.providerPaymentId ?? payment.providerPaymentId,
        method: result.method ?? payment.method,
        failureReason: change.payment === "failed" ? result.failureReason : null,
      },
    });
    if (updated.count !== 1) return false;
    await tx.order.update({
      where: { id: payment.orderId },
      data: { status: change.order, ...(input.locale ? { locale: input.locale } : {}) },
    });
    return true;
  });
  if (!applied) {
    const now = await prisma.payment.findUniqueOrThrow({
      where: { id: payment.id },
      include: { order: true },
    });
    change = { order: now.order.status, payment: now.status, becameFailed: false, becamePaid: false };
  }
  if (input.locale) {
    payment.order.locale = input.locale;
  }

  // Task 2.8: one reminder email after a failed payment. It is called on
  // every failure; the reminder itself makes sure only one ever goes out per
  // order. Only sent while the order is still unpaid.
  let reminder: ConfirmResult["reminder"] = null;
  if (change.payment === "failed" && change.order === "failed") {
    const order = payment.order;
    try {
      reminder = await remindAboutFailedPayment(failedPaymentReminderEvent(order));
    } catch (error) {
      // A reminder that can't be sent must not break checkout.
      console.error(`Failed-payment reminder for order ${order.id} could not be sent`, error);
      reminder = { status: "error" };
    }
  }

  // Task 2.5: the GST invoice, issued and emailed once the order is paid.
  const invoice = await invoiceIfPaid(
    change,
    {
      reference: orderReference(payment.order.number),
      amountPaise: payment.order.amountPaise,
      customerName: payment.order.customerName,
      customerEmail: payment.order.customerEmail,
      customerPhone: payment.order.customerPhone,
    },
    invoicePaidOrder,
  );

  return {
    ...change,
    reference: orderReference(payment.order.number),
    failureReason: change.payment === "failed" ? result.failureReason : null,
    reminder,
    invoice,
  };
}

/**
 * Refunds a paid order's captured payment in full (test mode / mock only).
 *
 * Single-shot: the payment is moved captured -> refunding in one
 * conditional update before the gateway is called. A second click, a
 * second tab or a retry finds nothing in "captured" and is refused, so the
 * gateway is asked to refund at most once. If the gateway refuses, the
 * payment goes back to captured and the admin can try again. If the site
 * stops between the gateway call and the last write, the payment stays in
 * "refunding" and the order page says so; check the gateway dashboard
 * before doing anything else with it.
 */
export async function refundOrder(orderId: string): Promise<{ status: OrderStatus }> {
  const prisma = getPrisma();
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: { where: { status: "captured" }, orderBy: { createdAt: "desc" } } },
  });
  if (!order) {
    throw new PaymentFlowError("Order not found", "not_found");
  }
  const payment = order.payments[0];
  if (!canRefund(order.status) || !payment?.providerPaymentId) {
    throw new PaymentFlowError(`Order is ${order.status}, so it can't be refunded`, "not_refundable");
  }

  const claimed = await prisma.payment.updateMany({
    where: { id: payment.id, status: "captured" },
    data: { status: "refunding" },
  });
  if (claimed.count !== 1) {
    throw new PaymentFlowError(
      "A refund for this order has already been started",
      "not_refundable",
    );
  }

  let refund: GatewayRefund;
  try {
    refund = await getPaymentGateway().refund(payment.providerPaymentId, payment.amountPaise);
  } catch (error) {
    // The gateway said no, so no money moved: let the admin try again.
    await prisma.payment.updateMany({
      where: { id: payment.id, status: "refunding" },
      data: { status: "captured" },
    });
    throw error;
  }

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: { status: "refunded", providerRefundId: refund.providerRefundId, refundedAt: new Date() },
    }),
    prisma.order.update({ where: { id: order.id }, data: { status: "refunded" } }),
  ]);
  return { status: "refunded" };
}

/** Creates a sample order to pay, until the cart (2.1) creates real ones. */
export async function createTestOrder(input: {
  amountPaise: number;
  customerEmail?: string | null;
}): Promise<{ id: string }> {
  const { amountPaise } = input;
  if (!Number.isInteger(amountPaise) || amountPaise < 100 || amountPaise > 10_000_000) {
    throw new RangeError("Amount must be between ₹1 and ₹1,00,000, in whole paise");
  }
  const order = await getPrisma().order.create({
    data: {
      amountPaise,
      note: "SAMPLE-test order",
      customerName: "SAMPLE-Test Customer",
      customerEmail: input.customerEmail?.trim() || null,
    },
    select: { id: true },
  });
  return order;
}

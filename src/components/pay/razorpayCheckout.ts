/**
 * Opens Razorpay Checkout (test mode) in the browser. UPI is shown first:
 * on an Android phone that lists the installed UPI apps (intent), on a
 * computer it shows a UPI QR code. Cards and net banking come next. Wallets
 * stay hidden until the PM team decides on them (plan question 6).
 *
 * Docs: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/
 */
const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open(): void;
  close(): void;
  on(event: "payment.failed", handler: () => void): void;
}

type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let loading: Promise<RazorpayConstructor> | null = null;

function loadScript(): Promise<RazorpayConstructor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  loading ??= new Promise<RazorpayConstructor>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () =>
      window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Razorpay did not load"));
    script.onerror = () => {
      loading = null;
      reject(new Error("Razorpay script failed to load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** The Checkout options that put UPI first and leave out wallets. */
export const CHECKOUT_DISPLAY_CONFIG = {
  display: {
    blocks: {
      upi: { name: "UPI", instruments: [{ method: "upi" }] },
      cards_netbanking: {
        name: "Cards and net banking",
        instruments: [{ method: "card" }, { method: "netbanking" }],
      },
    },
    sequence: ["block.upi", "block.cards_netbanking"],
    preferences: { show_default_blocks: false },
  },
} as const;

export async function openRazorpayCheckout(input: {
  keyId: string;
  providerOrderId: string;
  amountPaise: number;
  description: string;
  onSuccess: (ids: { razorpayPaymentId: string; razorpaySignature: string }) => void;
  /** Called when the attempt ends without success (failed or closed). */
  onEnd: () => void;
}): Promise<void> {
  const Razorpay = await loadScript();
  const checkout = new Razorpay({
    key: input.keyId,
    order_id: input.providerOrderId,
    amount: input.amountPaise,
    currency: "INR",
    name: "SAMPLE-Masala Co.",
    description: input.description,
    config: CHECKOUT_DISPLAY_CONFIG,
    // One try per attempt: a failure ends it, shows clearly on the order and
    // the customer retries from the result page.
    retry: { enabled: false },
    handler: (response: RazorpaySuccess) =>
      input.onSuccess({
        razorpayPaymentId: response.razorpay_payment_id,
        razorpaySignature: response.razorpay_signature,
      }),
    modal: { ondismiss: () => input.onEnd() },
  });
  checkout.on("payment.failed", () => {
    checkout.close();
    input.onEnd();
  });
  checkout.open();
}

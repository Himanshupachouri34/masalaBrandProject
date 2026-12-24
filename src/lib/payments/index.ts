import { getEnv } from "@/lib/env";
import { MockGateway } from "./mock";
import { RazorpayGateway } from "./razorpay";
import type { PaymentGateway } from "./types";

export type * from "./types";

let instance: MockGateway | RazorpayGateway | undefined;

/** Returns the gateway chosen by PAYMENT_PROVIDER ("mock" by default). */
export function getPaymentGateway(): MockGateway | RazorpayGateway {
  if (!instance) {
    const env = getEnv();
    switch (env.PAYMENT_PROVIDER) {
      case "mock":
        instance = new MockGateway();
        break;
      case "razorpay":
        instance = new RazorpayGateway(env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET);
        break;
    }
  }
  return instance;
}

export type { PaymentGateway };

import { formatInr, type Paise } from "@/lib/money/gst";

export interface ExpectedAmount {
  amountPaise: Paise;
  currency: "INR";
}

/**
 * A payment only counts when the gateway took exactly the amount we asked
 * for, in rupees. Returns why it doesn't count, or null when it matches.
 */
export function amountMismatchReason(
  paid: { amountPaise: number; currency: string },
  expected: ExpectedAmount,
): string | null {
  if (paid.currency !== expected.currency) {
    return `Paid in ${paid.currency}, but the order is in ${expected.currency}`;
  }
  if (paid.amountPaise !== expected.amountPaise) {
    return `Paid ${formatInr(paid.amountPaise)}, but the order is for ${formatInr(expected.amountPaise)}`;
  }
  return null;
}

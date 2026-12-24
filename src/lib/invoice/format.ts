import type { Paise } from "@/lib/money/gst";

/**
 * 14900 → "Rs. 149.00", with Indian digit grouping. The PDF uses "Rs."
 * because its built-in font has no rupee sign; the email matches it.
 */
export function formatRs(amount: Paise): string {
  const rupees = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 100);
  return `Rs. ${rupees}`;
}

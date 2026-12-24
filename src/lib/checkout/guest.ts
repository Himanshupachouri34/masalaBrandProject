import { z } from "zod";
import type { CourierService } from "@/lib/courier/types";

/**
 * Guest checkout (task 2.4): no account and no sign-up. The shopper gives a
 * phone number, an email (for the invoice, 2.5, and the reminder, 2.8) and
 * a delivery address, and learns before paying whether we
 * deliver to their pincode and roughly when.
 */

/**
 * Reads an Indian mobile number typed in any common way ("98765 43210",
 * "+91-98765-43210", "098765 43210") as its 10 digits. Null if it isn't one.
 */
export function normaliseIndianMobile(input: string): string | null {
  let digits = input.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** Indian pincodes are six digits and never start with 0. */
export function isValidPincode(input: string): boolean {
  return /^[1-9]\d{5}$/.test(input.trim());
}

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

/** Everything checkout asks for. Kept short so it takes under a minute on a phone. */
export const guestDetailsSchema = z.object({
  name: text(2, 80),
  phone: z
    .string()
    .transform((value, ctx) => {
      const phone = normaliseIndianMobile(value);
      if (!phone) ctx.addIssue({ code: "custom", message: "phone" });
      return phone ?? "";
    }),
  // Invoice (2.5) and failed-payment reminder (2.8) go by email.
  email: z.string().trim().toLowerCase().max(254).pipe(z.email({ message: "email" })),
  addressLine1: text(5, 200),
  addressLine2: z.string().trim().max(200).optional().default(""),
  city: text(2, 60),
  state: text(2, 60),
  pincode: z.string().trim().refine(isValidPincode, { message: "pincode" }),
});

export type GuestDetails = z.infer<typeof guestDetailsSchema>;
export type GuestField = keyof GuestDetails;

/** Field names with a problem, for the form to mark. Empty when all is well. */
export function guestDetailsProblems(input: unknown): GuestField[] {
  const result = guestDetailsSchema.safeParse(input);
  if (result.success) return [];
  return [...new Set(result.error.issues.map((issue) => issue.path[0] as GuestField))];
}

/**
 * The courier gives one estimate in days. The shopper sees a range starting
 * there, so a one-day slip doesn't break a promise.
 */
export const DELIVERY_SPREAD_DAYS = 2;
const SHOP_TIME_ZONE = "Asia/Kolkata";

/** A calendar date in India, as YYYY-MM-DD. */
function indiaDate(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SHOP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export interface DeliveryWindow {
  /** YYYY-MM-DD, Indian calendar dates. */
  earliest: string;
  latest: string;
}

export function deliveryWindow(estimatedDays: number, orderedAt: Date): DeliveryWindow {
  if (!Number.isInteger(estimatedDays) || estimatedDays < 0) {
    throw new RangeError(`estimatedDays must be a whole number of 0 or more, got ${estimatedDays}`);
  }
  const today = indiaDate(orderedAt);
  return {
    earliest: addDays(today, estimatedDays),
    latest: addDays(today, estimatedDays + DELIVERY_SPREAD_DAYS),
  };
}

export type PincodeAnswer =
  | { status: "invalid" }
  | { status: "unserviceable"; pincode: string }
  | { status: "ok"; pincode: string; window: DeliveryWindow; codAvailable: boolean };

/**
 * Asks the courier (mock in the dummy build, task 5.2) whether it delivers
 * to a pincode. Runs as soon as six digits are typed, so an unserviceable
 * pincode is told before the pay button, never after payment.
 */
export async function checkPincodeForCheckout(
  pincode: string,
  courier: Pick<CourierService, "checkPincode">,
  now: Date = new Date(),
): Promise<PincodeAnswer> {
  const code = pincode.trim();
  if (!isValidPincode(code)) return { status: "invalid" };
  const check = await courier.checkPincode(code);
  if (!check.serviceable || check.estimatedDays === null) return { status: "unserviceable", pincode: code };
  return {
    status: "ok",
    pincode: code,
    window: deliveryWindow(check.estimatedDays, now),
    codAvailable: check.codAvailable,
  };
}

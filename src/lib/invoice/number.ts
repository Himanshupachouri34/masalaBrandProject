/**
 * Invoice numbering.
 *
 * GST rules: an invoice number is at most 16 characters (letters, digits,
 * "-" and "/"), unique within a financial year, and consecutive. The
 * financial year runs 1 April to 31 March, counted in Indian time.
 *
 * Format: <prefix>/<FY>/<sequence>, e.g. SAMPLE/2627/0001 for the first
 * invoice of FY 2026-27. The sequence restarts at 1 every financial year.
 */

export const MAX_INVOICE_NUMBER_LENGTH = 16;
const MIN_SEQUENCE_DIGITS = 4;
const PREFIX_PATTERN = /^[A-Za-z0-9-]+$/;

export interface FinancialYear {
  /** "2026-27": stored on the invoice and used as the counter key. */
  label: string;
  /** "2627": printed inside the invoice number. */
  short: string;
}

/** The Indian financial year (April to March, in IST) that `date` falls in. */
export function financialYearOf(date: Date): FinancialYear {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const start = month >= 4 ? year : year - 1;
  const endShort = String((start + 1) % 100).padStart(2, "0");
  const startShort = String(start % 100).padStart(2, "0");
  return { label: `${start}-${endShort}`, short: `${startShort}${endShort}` };
}

export function assertInvoicePrefix(prefix: string): void {
  if (!PREFIX_PATTERN.test(prefix)) {
    throw new RangeError(
      `Invoice number prefix may only use letters, digits and "-", got "${prefix}"`,
    );
  }
  // Leave room for "/FY/" and the minimum sequence width.
  if (prefix.length + 6 + MIN_SEQUENCE_DIGITS > MAX_INVOICE_NUMBER_LENGTH) {
    throw new RangeError(`Invoice number prefix "${prefix}" is too long`);
  }
}

/**
 * Builds the invoice number. The sequence is zero-padded to fill the
 * 16-character limit (at most 6 digits, at least 4).
 */
export function formatInvoiceNumber(prefix: string, fyShort: string, sequence: number): string {
  assertInvoicePrefix(prefix);
  if (!/^\d{4}$/.test(fyShort)) {
    throw new RangeError(`Financial year must look like "2627", got "${fyShort}"`);
  }
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new RangeError(`Invoice sequence must be a whole number from 1, got ${sequence}`);
  }
  const base = `${prefix}/${fyShort}/`;
  const room = MAX_INVOICE_NUMBER_LENGTH - base.length;
  const digits = String(sequence);
  if (digits.length > room) {
    throw new RangeError(
      `Invoice sequence ${sequence} does not fit in ${MAX_INVOICE_NUMBER_LENGTH} characters with prefix "${prefix}"`,
    );
  }
  return base + digits.padStart(Math.min(room, 6), "0");
}

import { GST_RATES, type GstRate } from "@/lib/money/gst";
import { assertInvoicePrefix } from "./number";
import { GST_STATES } from "./states";
import type { SellerDetails } from "./types";

/**
 * SiteSetting keys that hold the seller's invoice details. The values are
 * seeded in prisma/seed.ts (SAMPLE- placeholders in the dummy build) and
 * become admin-editable with F3.
 */
export const INVOICE_SETTING_KEYS = {
  legalName: "invoiceSellerLegalName",
  address: "invoiceSellerAddress",
  stateCode: "invoiceSellerStateCode",
  gstin: "invoiceSellerGstin",
  fssai: "invoiceSellerFssai",
  invoicePrefix: "invoiceNumberPrefix",
  defaultHsn: "invoiceDefaultHsn",
  copyEmail: "invoiceCopyEmail",
  chargesGstRate: "invoiceChargesGstRate",
} as const;

const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const FSSAI_PATTERN = /^\d{14}$/;
const HSN_PATTERN = /^\d{4}(\d{2}){0,2}$/;

const isSample = (value: string) => value.startsWith("SAMPLE-");

/**
 * Turns SiteSetting rows into seller details, and refuses anything that
 * would print a wrong invoice. SAMPLE- placeholders skip the format checks
 * for GSTIN, FSSAI and HSN; real values must be well formed.
 */
export function parseSellerDetails(settings: Record<string, string | undefined>): SellerDetails {
  const missing = Object.values(INVOICE_SETTING_KEYS).filter((key) => !settings[key]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Invoice settings missing: ${missing.join(", ")}. Run npm run db:seed to load the sample values.`,
    );
  }
  const get = (key: keyof typeof INVOICE_SETTING_KEYS) => settings[INVOICE_SETTING_KEYS[key]]!.trim();

  const stateCode = get("stateCode");
  if (!GST_STATES[stateCode]) {
    throw new RangeError(`Seller state code "${stateCode}" is not a GST state code`);
  }
  const gstin = get("gstin");
  if (!isSample(gstin)) {
    if (!GSTIN_PATTERN.test(gstin)) throw new RangeError(`Seller GSTIN "${gstin}" is not valid`);
    if (gstin.slice(0, 2) !== stateCode) {
      throw new RangeError(`Seller GSTIN "${gstin}" is not for state ${stateCode}`);
    }
  }
  const fssai = get("fssai");
  if (!isSample(fssai) && !FSSAI_PATTERN.test(fssai)) {
    throw new RangeError(`FSSAI licence number "${fssai}" must be 14 digits`);
  }
  const defaultHsn = get("defaultHsn");
  if (!isSample(defaultHsn) && !HSN_PATTERN.test(defaultHsn)) {
    throw new RangeError(`Default HSN "${defaultHsn}" must be 4, 6 or 8 digits`);
  }
  const invoicePrefix = get("invoicePrefix");
  assertInvoicePrefix(invoicePrefix);
  const chargesGstRate = Number(get("chargesGstRate"));
  if (!(GST_RATES as readonly number[]).includes(chargesGstRate)) {
    throw new RangeError(`GST rate on charges "${get("chargesGstRate")}" is not a GST rate`);
  }

  return {
    legalName: get("legalName"),
    addressLines: get("address")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    stateCode,
    gstin,
    fssai,
    invoicePrefix,
    defaultHsn,
    copyEmail: get("copyEmail"),
    chargesGstRate: chargesGstRate as GstRate,
  };
}

/** Minimal shape of the Prisma client needed here, so tests can fake it. */
export interface SiteSettingReader {
  siteSetting: {
    findMany(args: {
      where: { key: { in: string[] } };
    }): Promise<Array<{ key: string; value: string }>>;
  };
}

export async function loadSellerDetails(db: SiteSettingReader): Promise<SellerDetails> {
  const rows = await db.siteSetting.findMany({
    where: { key: { in: Object.values(INVOICE_SETTING_KEYS) } },
  });
  return parseSellerDetails(Object.fromEntries(rows.map((row) => [row.key, row.value])));
}

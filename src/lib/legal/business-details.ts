import { cache } from "react";
import { getPrisma } from "@/lib/db/prisma";
import { reportDbReadFailure } from "@/lib/db/read-failure";

/**
 * The business details every footer and the contact page show (task 4.2):
 * legal name, addresses, FSSAI licence, phone, WhatsApp, email, hours and
 * the grievance officer. They are SiteSetting rows, so an admin can change
 * them without a developer (task 7.3). The sample values live in
 * prisma/seed.ts; the key names match F4's seed.
 */
export const BUSINESS_DETAIL_KEYS = {
  legalName: "legalName",
  registeredAddress: "registeredAddress",
  dispatchAddress: "dispatchAddress",
  fssaiLicence: "fssaiLicence",
  phone: "supportPhone",
  whatsapp: "whatsappNumber",
  email: "supportEmail",
  hours: "supportHours",
  grievanceOfficerName: "grievanceOfficerName",
  grievanceOfficerDesignation: "grievanceOfficerDesignation",
  grievanceOfficerEmail: "grievanceOfficerEmail",
  grievanceOfficerPhone: "grievanceOfficerPhone",
} as const;

export type BusinessDetailField = keyof typeof BUSINESS_DETAIL_KEYS;

/** Each field's value, or null when the setting is missing or empty. */
export type BusinessDetails = Record<BusinessDetailField, string | null>;

const FIELDS = Object.keys(BUSINESS_DETAIL_KEYS) as BusinessDetailField[];

/** Builds the details from SiteSetting rows. Missing or blank values become null. */
export function toBusinessDetails(rows: { key: string; value: string }[]): BusinessDetails {
  const byKey = new Map(rows.map((row) => [row.key, row.value.trim()]));
  return Object.fromEntries(
    FIELDS.map((field) => [field, byKey.get(BUSINESS_DETAIL_KEYS[field]) || null]),
  ) as BusinessDetails;
}

/**
 * Reads the details at request time. When the database can't be reached
 * every field is null, so the footer still renders (with "not set yet")
 * instead of breaking the page. Cached per request, because the footer and
 * the contact page both ask for them.
 */
export const getBusinessDetails = cache(async (): Promise<BusinessDetails> => {
  try {
    const rows = await getPrisma().siteSetting.findMany({
      where: { key: { in: Object.values(BUSINESS_DETAIL_KEYS) } },
    });
    return toBusinessDetails(rows);
  } catch (error) {
    reportDbReadFailure("the business details", error);
    return toBusinessDetails([]);
  }
});

/** True for a placeholder from the seed file ("SAMPLE-…"). */
export function isSampleDetail(value: string | null): boolean {
  return value !== null && /^\s*SAMPLE-/i.test(value);
}

/** True when any shown value is a sample, so the block carries a Sample tag. */
export function hasSampleDetails(details: BusinessDetails): boolean {
  return Object.values(details).some(isSampleDetail);
}

/**
 * A tel: link for a real phone number. Sample numbers get none, because
 * their digits could still belong to a real person.
 */
export function phoneHref(value: string | null): string | null {
  if (!value || isSampleDetail(value)) return null;
  const digits = value.replace(/[^\d+]/g, "");
  return digits.replace(/\D/g, "").length >= 10 ? `tel:${digits}` : null;
}

/** A mailto: link for a real address. Sample addresses are shown as text only. */
export function emailHref(value: string | null): string | null {
  if (!value || isSampleDetail(value) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return null;
  return `mailto:${value}`;
}

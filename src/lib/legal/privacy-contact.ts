import { getPrisma } from "@/lib/db/prisma";
import { BUSINESS_DETAIL_KEYS } from "./business-details";

/** Who customers write to about their data. Named in the checkout privacy notice. */
export type PrivacyContact = {
  name: string;
  email: string;
};

/**
 * SiteSetting keys. The privacy contact is the grievance officer from the
 * footer and contact page (task 4.2), so customers see one person in both
 * places. The sample values live in prisma/seed.ts.
 */
export const PRIVACY_CONTACT_KEYS = {
  name: BUSINESS_DETAIL_KEYS.grievanceOfficerName,
  email: BUSINESS_DETAIL_KEYS.grievanceOfficerEmail,
} as const;

/**
 * Builds the contact from SiteSetting rows. Throws when either value is
 * missing, because a privacy notice that names no contact fails task 4.3.
 */
export function toPrivacyContact(rows: { key: string; value: string }[]): PrivacyContact {
  const byKey = new Map(rows.map((row) => [row.key, row.value.trim()]));
  const name = byKey.get(PRIVACY_CONTACT_KEYS.name);
  const email = byKey.get(PRIVACY_CONTACT_KEYS.email);
  if (!name || !email) {
    throw new Error(
      "The privacy contact is not set. Run `npm run db:seed` to load the sample contact.",
    );
  }
  return { name, email };
}

export async function getPrivacyContact(): Promise<PrivacyContact> {
  const rows = await getPrisma().siteSetting.findMany({
    where: { key: { in: Object.values(PRIVACY_CONTACT_KEYS) } },
  });
  return toPrivacyContact(rows);
}

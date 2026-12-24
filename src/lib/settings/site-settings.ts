import { getPrisma } from "@/lib/db/prisma";
import { reportDbReadFailure } from "@/lib/db/read-failure";

/**
 * Site-wide settings stored in the SiteSetting table (sample values come
 * from prisma/seed.ts). Returns null when the setting is missing or the
 * database can't be reached, so a page never fails because of a setting.
 * A failed read is logged once, with the command that fixes it (issue #39).
 */
export async function getSiteSetting(key: string): Promise<string | null> {
  try {
    const row = await getPrisma().siteSetting.findUnique({ where: { key } });
    return row?.value ?? null;
  } catch (error) {
    reportDbReadFailure(`site setting "${key}"`, error);
    return null;
  }
}

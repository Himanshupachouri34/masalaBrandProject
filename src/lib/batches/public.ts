import { getPrisma } from "@/lib/db/prisma";

/**
 * Public reads for batch pages and lab reports. Only batches marked ready to
 * sell are public, and the supplier and raw lot never leave the admin.
 */
const PUBLIC_FIELDS = {
  code: true,
  productSlug: true,
  productNameEn: true,
  productNameHi: true,
  originEn: true,
  originHi: true,
  grindDate: true,
  packDate: true,
  bestBefore: true,
  pesticideResult: true,
  ethyleneOxideResult: true,
} as const;

export async function getPublicBatch(code: string) {
  return getPrisma().batch.findFirst({
    where: { code, status: "READY_TO_SELL" },
    select: PUBLIC_FIELDS,
  });
}

export type PublicBatch = NonNullable<Awaited<ReturnType<typeof getPublicBatch>>>;

/** The report PDF of a public batch, or null. */
export async function getPublicReport(code: string) {
  const batch = await getPrisma().batch.findFirst({
    where: { code, status: "READY_TO_SELL" },
    select: { reportPdf: true },
  });
  return batch?.reportPdf ?? null;
}

/** The shop's WhatsApp number from site settings (a sample in the dummy build). */
export async function getWhatsappNumber(): Promise<string | null> {
  const setting = await getPrisma().siteSetting.findUnique({ where: { key: "whatsappNumber" } });
  return setting?.value ?? null;
}

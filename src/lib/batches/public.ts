import { getPrisma } from "@/lib/db/prisma";

/**
 * Public reads for batch pages and lab reports. Ready-to-sell batches are
 * public; a FAILED batch's page only says it isn't on sale. Drafts are not
 * public, and the supplier, raw lot and failure reason never leave the
 * admin.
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
  status: true,
} as const;

export async function getPublicBatch(code: string) {
  return getPrisma().batch.findFirst({
    where: { code, status: { in: ["READY_TO_SELL", "FAILED"] } },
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

/** Ready batches for the lab reports list, optionally for one product. */
export async function listPublicReports(productSlug?: string) {
  return getPrisma().batch.findMany({
    where: { status: "READY_TO_SELL", ...(productSlug ? { productSlug } : {}) },
    orderBy: [{ packDate: "desc" }, { code: "asc" }],
    select: {
      code: true,
      productSlug: true,
      productNameEn: true,
      productNameHi: true,
      packDate: true,
      bestBefore: true,
    },
  });
}

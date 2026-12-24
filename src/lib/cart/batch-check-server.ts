import { getPrisma } from "@/lib/db/prisma";
import type { BatchStatusValue } from "@/lib/batches/types";
import type { CurrentBatchLookup } from "./batch-check";

/** Server only: reads each product's current batch (newest non-draft by pack date). */
export const prismaCurrentBatchLookup: CurrentBatchLookup = {
  async currentBatchStatuses(productSlugs) {
    const rows = await getPrisma().batch.findMany({
      where: { productSlug: { in: [...productSlugs] }, status: { not: "DRAFT" } },
      orderBy: [{ packDate: "desc" }, { createdAt: "desc" }],
      select: { productSlug: true, status: true },
    });
    const current = new Map<string, BatchStatusValue>();
    for (const row of rows) {
      if (!current.has(row.productSlug)) current.set(row.productSlug, row.status);
    }
    return current;
  },
};

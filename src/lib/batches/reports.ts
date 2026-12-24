/** Reports list for task 3.4: grouped by product, each product's batches newest first. */
export type ReportRow = {
  code: string;
  productSlug: string;
  productNameEn: string;
  productNameHi: string;
  packDate: Date;
};

export type ProductReports<T extends ReportRow> = {
  productSlug: string;
  productNameEn: string;
  productNameHi: string;
  batches: T[];
};

/**
 * Products are ordered by their English name (the slug breaks ties); within a
 * product, the newest pack date comes first, then the batch code.
 */
export function groupReportsByProduct<T extends ReportRow>(rows: readonly T[]): ProductReports<T>[] {
  const groups = new Map<string, ProductReports<T>>();
  for (const row of rows) {
    let group = groups.get(row.productSlug);
    if (!group) {
      group = {
        productSlug: row.productSlug,
        productNameEn: row.productNameEn,
        productNameHi: row.productNameHi,
        batches: [],
      };
      groups.set(row.productSlug, group);
    }
    group.batches.push(row);
  }
  for (const group of groups.values()) {
    group.batches.sort((a, b) => b.packDate.getTime() - a.packDate.getTime() || a.code.localeCompare(b.code));
  }
  return [...groups.values()].sort(
    (a, b) => a.productNameEn.localeCompare(b.productNameEn, "en") || a.productSlug.localeCompare(b.productSlug),
  );
}

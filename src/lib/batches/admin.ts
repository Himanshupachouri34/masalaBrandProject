import { getPrisma } from "@/lib/db/prisma";
import type { BatchStatusValue } from "./types";
import type { BatchFields } from "./schema";

/** Batch list for the admin screen (no PDF bytes). */
export async function listBatchesForAdmin() {
  return getPrisma().batch.findMany({
    orderBy: [{ packDate: "desc" }, { code: "asc" }],
    select: {
      code: true,
      productNameEn: true,
      packDate: true,
      status: true,
      failureReason: true,
      reportFileName: true,
    },
  });
}

/** One batch for the edit screen (no PDF bytes, just whether one is stored). */
export async function getBatchForAdmin(code: string) {
  const batch = await getPrisma().batch.findUnique({
    where: { code },
    omit: { reportPdf: true },
  });
  if (!batch) return null;
  return { ...batch, hasReportPdf: batch.reportFileName !== null };
}

export async function batchHasReport(code: string): Promise<boolean> {
  const batch = await getPrisma().batch.findUnique({ where: { code }, select: { reportFileName: true } });
  return batch?.reportFileName != null;
}

export async function batchCodeExists(code: string): Promise<boolean> {
  return (await getPrisma().batch.count({ where: { code } })) > 0;
}

export type ReportUpload = { bytes: Uint8Array<ArrayBuffer>; fileName: string };

/** The fields as saved: status and reason come from decideStatus, not straight from the form. */
export type BatchSave = Omit<BatchFields, "status" | "failureReason"> & {
  status: BatchStatusValue;
  failureReason: string | null;
};

function reportData(report: ReportUpload | null) {
  return report
    ? { reportPdf: report.bytes, reportFileName: report.fileName, reportUploadedAt: new Date() }
    : {};
}

export async function createBatch(code: string, fields: BatchSave, report: ReportUpload | null) {
  await getPrisma().batch.create({ data: { code, ...fields, ...reportData(report) } });
}

export async function updateBatch(code: string, fields: BatchSave, report: ReportUpload | null) {
  await getPrisma().batch.update({ where: { code }, data: { ...fields, ...reportData(report) } });
}

/** The stored report, for the admin preview (any status). */
export async function getReportForAdmin(code: string) {
  return getPrisma().batch.findUnique({
    where: { code },
    select: { reportPdf: true, reportFileName: true },
  });
}

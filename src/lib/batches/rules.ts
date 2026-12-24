import type { BatchStatusValue } from "./types";

export const READY_NEEDS_REPORT_MESSAGE =
  "Upload the NABL lab report PDF before marking this batch ready to sell.";

/**
 * Acceptance rule for task 3.1: a batch without a report PDF can't be marked
 * ready to sell. Returns the problem to show the admin, or null when the
 * status is allowed. The database enforces the same rule with a CHECK
 * constraint.
 */
export function statusProblem(status: BatchStatusValue, hasReportPdf: boolean): string | null {
  if (status === "READY_TO_SELL" && !hasReportPdf) {
    return READY_NEEDS_REPORT_MESSAGE;
  }
  return null;
}

import type { BatchStatusValue, EthyleneOxideResultValue, PesticideResultValue } from "./types";

export const READY_NEEDS_REPORT_MESSAGE =
  "Upload the NABL lab report PDF before marking this batch ready to sell.";
export const FAILED_NEEDS_REASON_MESSAGE = "Say why this batch failed.";
export const READY_NEEDS_PASSING_RESULTS_MESSAGE =
  "Record passing results (pesticide residues within limits, ethylene oxide not detected) before marking this batch ready to sell.";

type Results = { pesticideResult: PesticideResultValue; ethyleneOxideResult: EthyleneOxideResultValue };

/** True when the lab results fail the batch (Tech Lead, 2026-12-24). */
export function hasFailedResults({ pesticideResult, ethyleneOxideResult }: Results): boolean {
  return pesticideResult === "ABOVE_LIMITS" || ethyleneOxideResult === "DETECTED";
}

/** The reason filled in for the admin when failed results make a batch FAILED. */
export function failedResultsReason({ pesticideResult, ethyleneOxideResult }: Results): string {
  const reasons = [
    pesticideResult === "ABOVE_LIMITS" ? "pesticide residues above FSSAI limits" : null,
    ethyleneOxideResult === "DETECTED" ? "ethylene oxide detected" : null,
  ].filter(Boolean);
  const text = reasons.join(" and ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type StatusInput = Results & {
  status: BatchStatusValue;
  failureReason: string;
  hasReportPdf: boolean;
};

export type StatusDecision =
  | { ok: true; status: BatchStatusValue; failureReason: string | null; autoFailed: boolean }
  | { ok: false; field: "status" | "failureReason"; message: string };

/**
 * Works out the status a batch is saved with.
 * - Failed results always make the batch FAILED, whatever status was picked,
 *   with the admin's reason or one written from the results.
 * - FAILED needs a reason.
 * - READY_TO_SELL needs the report PDF (task 3.1 acceptance) and both
 *   results recorded as passing (Senior Developer's review), so a batch
 *   with a test still marked "not tested" can't go on sale.
 * The database enforces the same rules with CHECK constraints.
 */
export function decideStatus(input: StatusInput): StatusDecision {
  const reason = input.failureReason.trim();
  if (hasFailedResults(input)) {
    return {
      ok: true,
      status: "FAILED",
      failureReason: reason || failedResultsReason(input),
      autoFailed: input.status !== "FAILED",
    };
  }
  if (input.status === "FAILED") {
    return reason
      ? { ok: true, status: "FAILED", failureReason: reason, autoFailed: false }
      : { ok: false, field: "failureReason", message: FAILED_NEEDS_REASON_MESSAGE };
  }
  if (input.status === "READY_TO_SELL" && !input.hasReportPdf) {
    return { ok: false, field: "status", message: READY_NEEDS_REPORT_MESSAGE };
  }
  if (
    input.status === "READY_TO_SELL" &&
    (input.pesticideResult !== "WITHIN_LIMITS" || input.ethyleneOxideResult !== "NOT_DETECTED")
  ) {
    return { ok: false, field: "status", message: READY_NEEDS_PASSING_RESULTS_MESSAGE };
  }
  return { ok: true, status: input.status, failureReason: null, autoFailed: false };
}

/**
 * Whether a batch can be sold or added to the cart. Cart and checkout
 * (tasks 2.1 and 2.2) should check this for the batch being packed.
 */
export function canSellBatch(status: BatchStatusValue): boolean {
  return status === "READY_TO_SELL";
}

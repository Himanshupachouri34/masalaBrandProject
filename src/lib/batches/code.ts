/**
 * Batch codes are printed on the pack and in its QR code, and customers type
 * them into the lab-report box. Format (Tech Lead, 2026-12-24): letters,
 * digits and single hyphens, such as SAMPLE-HALDI-2612-01, at most 40
 * characters, stored and matched in upper case with outer spaces trimmed.
 * Anything else is rejected on save and on lookup.
 */
const BATCH_CODE_PATTERN = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
export const BATCH_CODE_MIN_LENGTH = 3;
export const BATCH_CODE_MAX_LENGTH = 40;

/** Trims and upper-cases: " sample-b001 " -> "SAMPLE-B001". Check the result with isValidBatchCode. */
export function normalizeBatchCode(input: string): string {
  return input.trim().toUpperCase();
}

/**
 * Reads a batch code from a URL path segment. Next.js hands dynamic
 * segments over still percent-encoded, so " SAMPLE-B001" arrives as
 * "%20SAMPLE-B001": decode first, then trim and upper-case. A malformed
 * escape (such as "%E0%A4%A") is kept as typed, so the lookup simply finds
 * nothing instead of throwing.
 */
export function batchCodeFromPath(segment: string): string {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch (error) {
    // A malformed escape keeps the raw segment; anything else is a real error.
    if (!(error instanceof URIError)) throw error;
  }
  return normalizeBatchCode(decoded);
}

/** A code shortened for showing back to the visitor (the not-found message). */
export function batchCodeForDisplay(code: string): string {
  return code.length > 60 ? `${code.slice(0, 60)}…` : code;
}

export function isValidBatchCode(code: string): boolean {
  return (
    code.length >= BATCH_CODE_MIN_LENGTH &&
    code.length <= BATCH_CODE_MAX_LENGTH &&
    BATCH_CODE_PATTERN.test(code)
  );
}

/**
 * Batch value lists, kept free of Prisma imports so the rules and tests in
 * this folder run without a database. They match the enums in
 * prisma/schema.prisma.
 */
export const BATCH_STATUSES = ["DRAFT", "READY_TO_SELL", "FAILED"] as const;
export type BatchStatusValue = (typeof BATCH_STATUSES)[number];

export const PESTICIDE_RESULTS = ["NOT_TESTED", "WITHIN_LIMITS", "ABOVE_LIMITS"] as const;
export type PesticideResultValue = (typeof PESTICIDE_RESULTS)[number];

export const ETHYLENE_OXIDE_RESULTS = ["NOT_TESTED", "NOT_DETECTED", "DETECTED"] as const;
export type EthyleneOxideResultValue = (typeof ETHYLENE_OXIDE_RESULTS)[number];

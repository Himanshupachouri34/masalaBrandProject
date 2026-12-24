/**
 * Helpers for values kept in the SiteSetting table, which stores everything
 * as text. Seeded placeholder values start with "SAMPLE-" (for example
 * "SAMPLE-49900"), so the shop can show a Sample tag next to them and one
 * search for SAMPLE finds every value to replace before production.
 */
export const SAMPLE_PREFIX = "SAMPLE-";

export interface SettingValue<T> {
  value: T;
  /** True when the stored value is a seeded placeholder. */
  sample: boolean;
}

function stripSample(raw: string): { text: string; sample: boolean } {
  const text = raw.trim();
  return text.startsWith(SAMPLE_PREFIX)
    ? { text: text.slice(SAMPLE_PREFIX.length), sample: true }
    : { text, sample: false };
}

/** Reads a whole number of paise. Returns null for a missing or invalid value. */
export function readPaise(raw: string | undefined): SettingValue<number> | null {
  if (raw === undefined) return null;
  const { text, sample } = stripSample(raw);
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) ? { value, sample } : null;
}

/** Reads "true" or "false". Anything else counts as missing. */
export function readBoolean(raw: string | undefined): SettingValue<boolean> | null {
  if (raw === undefined) return null;
  const { text, sample } = stripSample(raw);
  if (text === "true") return { value: true, sample };
  if (text === "false") return { value: false, sample };
  return null;
}

import type { Locale } from "@/i18n/routing";

const formats: Record<Locale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" }),
  hi: new Intl.DateTimeFormat("hi-IN", { dateStyle: "long", timeZone: "UTC" }),
};

/** Batch dates are stored as midnight UTC, so they are shown in UTC to keep the day. */
export function formatBatchDate(date: Date, locale: Locale): string {
  return formats[locale].format(date);
}

/** The product name in the page's language. */
export function productName(batch: { productNameEn: string; productNameHi: string }, locale: Locale): string {
  return locale === "hi" ? batch.productNameHi : batch.productNameEn;
}

export function origin(batch: { originEn: string; originHi: string }, locale: Locale): string {
  return locale === "hi" ? batch.originHi : batch.originEn;
}

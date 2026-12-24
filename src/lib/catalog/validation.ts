import { z } from "zod";
import { GST_RATES } from "@/lib/money/gst";
import { rupeesToPaise } from "@/lib/money/parse";

/**
 * Rules for what admin can save. Server Actions run these on every save, so
 * a bad value never reaches the database even if the form is bypassed.
 */

const text = (max: number) => z.string().trim().max(max).default("");
const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);

// Paths from our own upload route or plain http(s) links only.
const photoUrl = z
  .string()
  .trim()
  .max(500)
  .default("")
  .refine((v) => v === "" || v.startsWith("/api/media/") || /^https?:\/\//.test(v), {
    message: "Use an uploaded photo or an http(s) link",
  });

// An unticked checkbox is simply missing from the form data.
const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

export const productInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Web address name is required")
    .max(80)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes only"),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  category: z.enum(["HING", "BLEND", "SINGLE", "COMBO"]),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),

  nameEn: requiredText("English name", 120),
  nameHi: requiredText("Hindi name", 120),
  shortDescriptionEn: text(500),
  shortDescriptionHi: text(500),
  howToUseEn: text(2000),
  howToUseHi: text(2000),
  sourcingLineEn: text(300),
  sourcingLineHi: text(300),

  gstRate: z.coerce
    .number()
    .int()
    .refine((v) => (GST_RATES as readonly number[]).includes(v), "Pick a GST rate from the list"),
  hsnCode: text(40),

  ingredientsEn: text(1000),
  ingredientsHi: text(1000),
  nutritionEnergy: text(40),
  nutritionProtein: text(40),
  nutritionCarbohydrate: text(40),
  nutritionSugars: text(40),
  nutritionFat: text(40),
  nutritionSaturatedFat: text(40),
  nutritionSodium: text(40),
  isVeg: checkbox,
  manufacturerName: text(200),
  manufacturerAddress: text(500),
  fssaiLicence: text(40),
  allergenNoteEn: text(300),
  allergenNoteHi: text(300),
  labelPhotoUrl: photoUrl,
  photoUrl: photoUrl,
});

export type ProductInput = z.infer<typeof productInputSchema>;

const rupees = (label: string) =>
  z
    .string()
    .transform((v, ctx) => {
      const paise = rupeesToPaise(v);
      if (paise === null || paise <= 0) {
        ctx.addIssue({ code: "custom", message: `${label} must be an amount in rupees, like 149.00` });
        return z.NEVER;
      }
      return paise;
    });

export const packSizeInputSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .min(1, "SKU is required")
      .max(60)
      .regex(/^[A-Za-z0-9-]+$/, "SKU: letters, numbers and dashes only"),
    grams: z.coerce.number().int("Net quantity must be whole grams").min(1).max(100000),
    price: rupees("Price"),
    mrp: rupees("MRP"),
    stock: z.coerce.number().int("Stock must be a whole number").min(0).max(1000000),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  })
  .refine((v) => v.price <= v.mrp, {
    message: "Price can't be more than the MRP",
    path: ["price"],
  });

export type PackSizeInput = z.infer<typeof packSizeInputSchema>;

export const contentPageInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Web address name is required")
    .max(80)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes only"),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  titleEn: requiredText("English title", 200),
  titleHi: requiredText("Hindi title", 200),
  bodyEn: text(50000),
  bodyHi: text(50000),
});

export type ContentPageInput = z.infer<typeof contentPageInputSchema>;

export const claimApprovalInputSchema = z.object({
  kind: z.enum(["ORGANIC", "GI_HATHRAS_HING"]),
  reference: requiredText("Certificate or registration number", 100),
  issuedBy: requiredText("Issued by", 200),
  validUntil: z
    .string()
    .trim()
    .default("")
    .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), {
      message: "Valid until must be a date, or empty if it doesn't expire",
    })
    .transform((v) => (v === "" ? null : new Date(`${v}T00:00:00Z`))),
});

export type ClaimApprovalInput = z.infer<typeof claimApprovalInputSchema>;

/** FormData → plain object of strings, for the schemas above. */
export function formToObject(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

/** First problem as one readable line, for showing above the form. */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  return issue ? issue.message : "Something in the form isn't valid";
}

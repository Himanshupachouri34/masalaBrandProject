/**
 * What the label block needs before a product can be published (task 1.2).
 * Admin refuses to publish while anything here is missing, and the shop
 * won't show a published product that somehow lacks it.
 */

export interface LabelFields {
  nameEn: string;
  nameHi: string;
  ingredientsEn: string;
  ingredientsHi: string;
  nutritionEnergy: string;
  nutritionProtein: string;
  nutritionCarbohydrate: string;
  nutritionSugars: string;
  nutritionFat: string;
  nutritionSaturatedFat: string;
  nutritionSodium: string;
  manufacturerName: string;
  manufacturerAddress: string;
  fssaiLicence: string;
  allergenNoteEn: string;
  allergenNoteHi: string;
}

/** Field → the name admin shows when it's missing. */
export const REQUIRED_LABEL_FIELDS: ReadonlyArray<[keyof LabelFields, string]> = [
  ["nameEn", "Name (English)"],
  ["nameHi", "Name (Hindi)"],
  ["ingredientsEn", "Ingredients (English)"],
  ["ingredientsHi", "Ingredients (Hindi)"],
  ["nutritionEnergy", "Energy"],
  ["nutritionProtein", "Protein"],
  ["nutritionCarbohydrate", "Carbohydrate"],
  ["nutritionSugars", "Total sugars"],
  ["nutritionFat", "Total fat"],
  ["nutritionSaturatedFat", "Saturated fat"],
  ["nutritionSodium", "Sodium"],
  ["manufacturerName", "Manufacturer or packer name"],
  ["manufacturerAddress", "Manufacturer or packer address"],
  ["fssaiLicence", "FSSAI licence number"],
  ["allergenNoteEn", "Allergen note (English)"],
  ["allergenNoteHi", "Allergen note (Hindi)"],
];

/**
 * Names of the label details still missing. Net quantity and MRP live on
 * pack sizes, so a product needs at least one pack size too.
 */
export function missingLabelFields(product: LabelFields, packSizeCount: number): string[] {
  const missing = REQUIRED_LABEL_FIELDS.filter(([field]) => product[field].trim() === "").map(
    ([, label]) => label,
  );
  if (packSizeCount === 0) missing.push("At least one pack size (net quantity and MRP)");
  return missing;
}

export function publishBlockedMessage(missing: string[]): string {
  return `Fill these in before publishing: ${missing.join(", ")}`;
}

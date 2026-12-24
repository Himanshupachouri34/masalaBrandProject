import type { Product } from "@/generated/prisma/client";
import { GST_RATES } from "@/lib/money/gst";
import { saveProduct } from "../actions";
import {
  CheckboxField,
  Fieldset,
  FileField,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from "./fields";

const CATEGORIES = [
  { value: "HING", label: "Hing" },
  { value: "BLEND", label: "Blend" },
  { value: "SINGLE", label: "Single spice" },
  { value: "COMBO", label: "Combo" },
] as const;

const STATUSES = [
  { value: "DRAFT", label: "Draft (hidden from the shop)" },
  { value: "PUBLISHED", label: "Published (shown in the shop)" },
] as const;

/** One form for adding and editing a product. */
export function ProductForm({ product }: { product?: Product }) {
  const p = product;
  return (
    <form action={saveProduct} className="flex flex-col gap-6">
      {p ? <input type="hidden" name="id" value={p.id} /> : null}

      <Fieldset legend="Basics">
        <TextField name="nameEn" label="Name (English)" defaultValue={p?.nameEn} required lang="en" />
        <TextField name="nameHi" label="Name (Hindi)" defaultValue={p?.nameHi} required lang="hi" />
        <TextField
          name="slug"
          label="Web address name"
          defaultValue={p?.slug}
          required
          hint="Lowercase letters, numbers and dashes, like haldi-turmeric"
        />
        <SelectField name="category" label="Category" defaultValue={p?.category ?? "SINGLE"} options={CATEGORIES} />
        <SelectField name="status" label="Status" defaultValue={p?.status ?? "DRAFT"} options={STATUSES} />
        <TextField name="sortOrder" label="Order in lists" type="number" inputMode="numeric" defaultValue={p?.sortOrder ?? 0} />
      </Fieldset>

      <Fieldset legend="Shop text">
        <TextArea name="shortDescriptionEn" label="Short description (English)" defaultValue={p?.shortDescriptionEn} lang="en" />
        <TextArea name="shortDescriptionHi" label="Short description (Hindi)" defaultValue={p?.shortDescriptionHi} lang="hi" />
        <TextArea name="howToUseEn" label="How to use (English)" defaultValue={p?.howToUseEn} lang="en" />
        <TextArea name="howToUseHi" label="How to use (Hindi)" defaultValue={p?.howToUseHi} lang="hi" />
        <TextField name="sourcingLineEn" label="Sourcing line (English)" defaultValue={p?.sourcingLineEn} lang="en" />
        <TextField name="sourcingLineHi" label="Sourcing line (Hindi)" defaultValue={p?.sourcingLineHi} lang="hi" />
      </Fieldset>

      <Fieldset legend="Photos">
        <FileField name="photoFile" label="Product photo" hint="JPEG, PNG or WebP, up to 5 MB. Leave empty to keep the current one." />
        <TextField name="photoUrl" label="Product photo address" defaultValue={p?.photoUrl} />
        <FileField name="labelPhotoFile" label="Label photo" hint="A clear photo of the printed label." />
        <TextField name="labelPhotoUrl" label="Label photo address" defaultValue={p?.labelPhotoUrl} />
      </Fieldset>

      <Fieldset legend="Label details">
        <TextArea name="ingredientsEn" label="Ingredients (English)" defaultValue={p?.ingredientsEn} lang="en" />
        <TextArea name="ingredientsHi" label="Ingredients (Hindi)" defaultValue={p?.ingredientsHi} lang="hi" />
        <CheckboxField name="isVeg" label="Vegetarian (green dot)" defaultChecked={p?.isVeg ?? true} />
        <TextField name="manufacturerName" label="Manufacturer or packer name" defaultValue={p?.manufacturerName} />
        <TextArea name="manufacturerAddress" label="Manufacturer or packer address" defaultValue={p?.manufacturerAddress} />
        <TextField name="fssaiLicence" label="FSSAI licence number" defaultValue={p?.fssaiLicence} />
        <TextField name="allergenNoteEn" label="Allergen note (English)" defaultValue={p?.allergenNoteEn} lang="en" />
        <TextField name="allergenNoteHi" label="Allergen note (Hindi)" defaultValue={p?.allergenNoteHi} lang="hi" />
      </Fieldset>

      <Fieldset legend="Nutrition per 100 g (as printed on the pack)">
        <TextField name="nutritionEnergy" label="Energy" defaultValue={p?.nutritionEnergy} hint="For example 350 kcal" />
        <TextField name="nutritionProtein" label="Protein" defaultValue={p?.nutritionProtein} />
        <TextField name="nutritionCarbohydrate" label="Carbohydrate" defaultValue={p?.nutritionCarbohydrate} />
        <TextField name="nutritionSugars" label="Total sugars" defaultValue={p?.nutritionSugars} />
        <TextField name="nutritionFat" label="Total fat" defaultValue={p?.nutritionFat} />
        <TextField name="nutritionSaturatedFat" label="Saturated fat" defaultValue={p?.nutritionSaturatedFat} />
        <TextField name="nutritionSodium" label="Sodium" defaultValue={p?.nutritionSodium} />
      </Fieldset>

      <Fieldset legend="Tax">
        <SelectField
          name="gstRate"
          label="GST rate"
          defaultValue={p?.gstRate ?? 5}
          options={GST_RATES.map((r) => ({ value: r, label: `${r}%` }))}
        />
        <TextField name="hsnCode" label="HSN code" defaultValue={p?.hsnCode} />
      </Fieldset>

      <SubmitButton>{p ? "Save product" : "Add product"}</SubmitButton>
    </form>
  );
}

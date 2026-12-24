import type { ProductCardProps } from "@/components/product/product-card";

/**
 * SAMPLE products for the design preview page only. They show how cards look
 * with short and long names, single and multiple packs. Real (sample) product
 * data comes from the database once task F3 adds the product model.
 */
export const SAMPLE_PREVIEW_PRODUCTS: Record<
  "en" | "hi",
  Array<Pick<ProductCardProps, "name" | "altName" | "packLabel" | "price" | "priceFrom">>
> = {
  en: [
    { name: "SAMPLE-Haldi", altName: "Turmeric", packLabel: "100 g", price: 14900, priceFrom: true },
    { name: "SAMPLE-Hing", altName: "Asafoetida", packLabel: "25 g", price: 19900 },
    {
      name: "SAMPLE-Garam Masala Kitchen King Blend",
      altName: "Spice blend",
      packLabel: "200 g",
      price: 24900,
      priceFrom: true,
    },
    { name: "SAMPLE-Lal Mirch", altName: "Red chilli", packLabel: "100 g", price: 9900 },
  ],
  hi: [
    { name: "SAMPLE-हल्दी", altName: "Haldi", packLabel: "100 ग्राम", price: 14900, priceFrom: true },
    { name: "SAMPLE-हींग", altName: "Hing", packLabel: "25 ग्राम", price: 19900 },
    {
      name: "SAMPLE-गरम मसाला किचन किंग ब्लेंड",
      altName: "Garam Masala",
      packLabel: "200 ग्राम",
      price: 24900,
      priceFrom: true,
    },
    { name: "SAMPLE-लाल मिर्च", altName: "Lal Mirch", packLabel: "100 ग्राम", price: 9900 },
  ],
};

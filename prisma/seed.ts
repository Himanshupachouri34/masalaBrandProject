/**
 * THE single seed file for the dummy build.
 *
 * Rules (from the Tech Lead's plan):
 * - Every placeholder value lives in this file, nowhere else.
 * - Every sample text value starts with "SAMPLE-" so a search for SAMPLE
 *   finds it. Numbers (prices, grams, stock, the free-shipping amount) can't
 *   carry the prefix, so they sit in constants whose names start with SAMPLE_
 *   (or, for settings, in keys or values that carry it).
 * - No real prices, supplier names or lab reports: the repo is public.
 * - The shop shows a "Sample" tag next to any value that starts with
 *   SAMPLE- (see src/lib/sample.ts).
 *
 * Run with: npm run db:seed (safe to run again; it upserts).
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

// --- Site settings ----------------------------------------------------------

export const SAMPLE_SETTINGS: Record<string, string> = {
  brandName: "SAMPLE-Masala Co.",
  supportEmail: "SAMPLE-support@sample.invalid",
  // +91 00000 00000: no Indian mobile number starts with 0, so this can't
  // reach a real person.
  whatsappNumber: "SAMPLE-910000000000",
  // Agreed starter combo: haldi, mirch and dhaniya (task 2.2).
  starterComboContents: "SAMPLE-sample-haldi, sample-mirch, sample-dhaniya",
  // Cart (task 2.1). Amounts in paise, GST included: ₹499 free-shipping
  // threshold and a ₹49 shipping fee below it. Same keys and values as
  // 2.4's branch (#10), so the two seeds agree.
  freeShippingThresholdPaise: "SAMPLE-49900",
  shippingFeePaise: "SAMPLE-4900",
  // One GST rate for goods, shipping and the COD fee (dummy default 5%).
  gstRatePercent: "SAMPLE-5",
  // Default amount for "Create a test order" in /admin/orders (₹149.00).
  "SAMPLE-testOrderAmountPaise": "14900",

  // Task 4.2: shown in every footer and on the contact page, next to
  // supportEmail and whatsappNumber above.
  // Phone numbers are +91 00000 00000: no Indian number starts with 0, so
  // they can't reach a real person.
  legalName: "SAMPLE-Masala Co. Private Limited",
  registeredAddress: "SAMPLE-1 Sample Street, Hathras, Uttar Pradesh 204101",
  dispatchAddress: "SAMPLE-2 Sample Godown Road, Hathras, Uttar Pradesh 204101",
  fssaiLicence: "SAMPLE-FSSAI-000",
  supportPhone: "SAMPLE-+91 00000 00000",
  supportHours: "SAMPLE-Mon to Sat, 10 am to 6 pm",
  // The grievance officer is also the contact named in the checkout privacy
  // notice (task 4.3).
  grievanceOfficerName: "SAMPLE-Sample Officer",
  grievanceOfficerDesignation: "SAMPLE-Grievance Officer",
  grievanceOfficerEmail: "SAMPLE-grievance@sample.invalid",
  grievanceOfficerPhone: "SAMPLE-+91 00000 00000",

  // Task 2.5: seller details printed on every GST invoice. While these are
  // SAMPLE- values the invoice and its email are marked SAMPLE.
  invoiceSellerLegalName: "SAMPLE-Masala Co. Private Limited",
  invoiceSellerAddress: "SAMPLE-1 Sample Road\nSAMPLE-Industrial Area, Hathras\nUttar Pradesh 204101",
  // Not a placeholder: GST state code of Uttar Pradesh, where the brand is.
  // It decides CGST + SGST (same state) or IGST (other states).
  invoiceSellerStateCode: "09",
  invoiceSellerGstin: "SAMPLE-09AAAAA0000A1Z5",
  invoiceSellerFssai: "SAMPLE-10000000000000",
  // Invoice numbers look like SAMPLE/2627/0001 (16 characters at most).
  invoiceNumberPrefix: "SAMPLE",
  // Used when a line has no HSN of its own (products and their HSN codes
  // arrive with F3).
  invoiceDefaultHsn: "SAMPLE-0910",
  // Every invoice email is copied here; Mailpit catches it.
  invoiceCopyEmail: "SAMPLE-invoices@sample.invalid",
};

// --- Orders -----------------------------------------------------------------

// Three sample orders, so /admin/orders shows a paid, a failed and a
// refunded order straight away (task 2.3). Amounts are sample paise.
export const SAMPLE_ORDERS = [
  {
    providerOrderId: "SAMPLE-order_paid",
    amountPaise: 14900,
    orderStatus: "paid",
    payment: { status: "captured", method: "upi_intent", providerPaymentId: "SAMPLE-pay_paid" },
  },
  {
    providerOrderId: "SAMPLE-order_failed",
    amountPaise: 29800,
    orderStatus: "failed",
    payment: {
      status: "failed",
      method: "card",
      providerPaymentId: "SAMPLE-pay_failed",
      failureReason: "SAMPLE-Card declined by the bank",
    },
  },
  {
    providerOrderId: "SAMPLE-order_refunded",
    amountPaise: 19900,
    orderStatus: "refunded",
    payment: {
      status: "refunded",
      method: "netbanking",
      providerPaymentId: "SAMPLE-pay_refunded",
      providerRefundId: "SAMPLE-rfnd_refunded",
    },
  },
] as const;

// --- Products ---------------------------------------------------------------

type Category = "HING" | "BLEND" | "SINGLE" | "COMBO";

export interface SamplePack {
  sku: string;
  grams: number;
  pricePaise: number;
  mrpPaise: number;
  stock: number;
}

export interface SampleProduct {
  slug: string;
  category: Category;
  nameEn: string;
  nameHi: string;
  shortDescriptionEn: string;
  shortDescriptionHi: string;
  howToUseEn: string;
  howToUseHi: string;
  sourcingLineEn: string;
  sourcingLineHi: string;
  hsnCode: string;
  ingredientsEn: string;
  ingredientsHi: string;
  allergenNoteEn: string;
  allergenNoteHi: string;
  packs: SamplePack[];
}

// Label data shared by every sample product.
export const SAMPLE_LABEL = {
  manufacturerName: "SAMPLE-Masala Co. Private Limited",
  manufacturerAddress: "SAMPLE-1 Sample Street, Hathras, Uttar Pradesh 204101",
  fssaiLicence: "SAMPLE-FSSAI-000",
  nutritionEnergy: "SAMPLE-350 kcal",
  nutritionProtein: "SAMPLE-10 g",
  nutritionCarbohydrate: "SAMPLE-60 g",
  nutritionSugars: "SAMPLE-3 g",
  nutritionFat: "SAMPLE-8 g",
  nutritionSaturatedFat: "SAMPLE-1 g",
  nutritionSodium: "SAMPLE-30 mg",
  // Label photos come from Himanshu's packs. Empty until then.
  labelPhotoUrl: "",
  photoUrl: "",
};

const NO_ALLERGEN_EN = "SAMPLE-Packed in a unit that also handles mustard.";
const NO_ALLERGEN_HI = "SAMPLE-ऐसी इकाई में पैक किया गया जहाँ सरसों भी संभाली जाती है।";

function packs(code: string, sizes: Array<[grams: number, price: number, mrp: number]>): SamplePack[] {
  return sizes.map(([grams, price, mrp]) => ({
    sku: `SAMPLE-${code}-${grams}`,
    grams,
    pricePaise: price * 100,
    mrpPaise: mrp * 100,
    stock: 25,
  }));
}

/** Prices, pack sizes, sourcing lines and label text: all placeholders. */
export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    slug: "sample-hing",
    category: "HING",
    nameEn: "SAMPLE-Hing (Asafoetida)",
    nameHi: "SAMPLE-हींग",
    shortDescriptionEn: "SAMPLE-Strong compounded hing, made in Hathras.",
    shortDescriptionHi: "SAMPLE-हाथरस में बनी तेज़ हींग।",
    howToUseEn: "SAMPLE-Add a pinch to hot ghee or oil before the dal.",
    howToUseHi: "SAMPLE-दाल से पहले गरम घी या तेल में एक चुटकी डालें।",
    sourcingLineEn: "SAMPLE-Resin origin to be confirmed; compounded in Hathras.",
    sourcingLineHi: "SAMPLE-राल का स्रोत तय होना बाकी; हाथरस में तैयार।",
    hsnCode: "SAMPLE-HSN-0000",
    ingredientsEn: "SAMPLE-Asafoetida resin, wheat flour, gum arabic.",
    ingredientsHi: "SAMPLE-हींग राल, गेहूँ का आटा, गोंद।",
    allergenNoteEn: "SAMPLE-Contains wheat (gluten).",
    allergenNoteHi: "SAMPLE-इसमें गेहूँ (ग्लूटेन) है।",
    packs: packs("HING", [
      [10, 79, 89],
      [25, 179, 199],
      [50, 329, 349],
    ]),
  },
  {
    slug: "sample-haldi",
    category: "SINGLE",
    nameEn: "SAMPLE-Haldi (Turmeric)",
    nameHi: "SAMPLE-हल्दी",
    shortDescriptionEn: "SAMPLE-Bright, earthy ground turmeric.",
    shortDescriptionHi: "SAMPLE-चटक रंग की पिसी हल्दी।",
    howToUseEn: "SAMPLE-Half a teaspoon in sabzi, dal or milk.",
    howToUseHi: "SAMPLE-सब्ज़ी, दाल या दूध में आधा चम्मच।",
    sourcingLineEn: "SAMPLE-Sourcing line to be confirmed.",
    sourcingLineHi: "SAMPLE-स्रोत की जानकारी तय होना बाकी।",
    hsnCode: "SAMPLE-HSN-0000",
    ingredientsEn: "SAMPLE-Turmeric.",
    ingredientsHi: "SAMPLE-हल्दी।",
    allergenNoteEn: NO_ALLERGEN_EN,
    allergenNoteHi: NO_ALLERGEN_HI,
    packs: packs("HALDI", [
      [100, 69, 79],
      [200, 129, 149],
      [500, 299, 329],
    ]),
  },
  {
    slug: "sample-mirch",
    category: "SINGLE",
    nameEn: "SAMPLE-Lal Mirch (Red Chilli)",
    nameHi: "SAMPLE-लाल मिर्च",
    shortDescriptionEn: "SAMPLE-Medium-hot ground red chilli.",
    shortDescriptionHi: "SAMPLE-मध्यम तीखी पिसी लाल मिर्च।",
    howToUseEn: "SAMPLE-To taste, in curries and tadka.",
    howToUseHi: "SAMPLE-स्वाद अनुसार, सब्ज़ी और तड़के में।",
    sourcingLineEn: "SAMPLE-Sourcing line to be confirmed.",
    sourcingLineHi: "SAMPLE-स्रोत की जानकारी तय होना बाकी।",
    hsnCode: "SAMPLE-HSN-0000",
    ingredientsEn: "SAMPLE-Red chilli.",
    ingredientsHi: "SAMPLE-लाल मिर्च।",
    allergenNoteEn: NO_ALLERGEN_EN,
    allergenNoteHi: NO_ALLERGEN_HI,
    packs: packs("MIRCH", [
      [100, 79, 89],
      [200, 149, 169],
      [500, 349, 379],
    ]),
  },
  {
    slug: "sample-dhaniya",
    category: "SINGLE",
    nameEn: "SAMPLE-Dhaniya (Coriander)",
    nameHi: "SAMPLE-धनिया",
    shortDescriptionEn: "SAMPLE-Fresh-smelling ground coriander.",
    shortDescriptionHi: "SAMPLE-ताज़ी खुशबू वाला पिसा धनिया।",
    howToUseEn: "SAMPLE-One teaspoon in most curries.",
    howToUseHi: "SAMPLE-ज़्यादातर सब्ज़ियों में एक चम्मच।",
    sourcingLineEn: "SAMPLE-Sourcing line to be confirmed.",
    sourcingLineHi: "SAMPLE-स्रोत की जानकारी तय होना बाकी।",
    hsnCode: "SAMPLE-HSN-0000",
    ingredientsEn: "SAMPLE-Coriander seed.",
    ingredientsHi: "SAMPLE-धनिया बीज।",
    allergenNoteEn: NO_ALLERGEN_EN,
    allergenNoteHi: NO_ALLERGEN_HI,
    packs: packs("DHANIYA", [
      [100, 59, 69],
      [200, 109, 129],
      [500, 249, 279],
    ]),
  },
  {
    slug: "sample-jeera",
    category: "SINGLE",
    nameEn: "SAMPLE-Jeera (Cumin)",
    nameHi: "SAMPLE-जीरा",
    shortDescriptionEn: "SAMPLE-Ground roasted cumin.",
    shortDescriptionHi: "SAMPLE-भुना पिसा जीरा।",
    howToUseEn: "SAMPLE-Sprinkle on raita, chaat or dal.",
    howToUseHi: "SAMPLE-रायते, चाट या दाल पर छिड़कें।",
    sourcingLineEn: "SAMPLE-Sourcing line to be confirmed.",
    sourcingLineHi: "SAMPLE-स्रोत की जानकारी तय होना बाकी।",
    hsnCode: "SAMPLE-HSN-0000",
    ingredientsEn: "SAMPLE-Cumin seed.",
    ingredientsHi: "SAMPLE-जीरा बीज।",
    allergenNoteEn: NO_ALLERGEN_EN,
    allergenNoteHi: NO_ALLERGEN_HI,
    packs: packs("JEERA", [
      [100, 99, 109],
      [200, 189, 209],
    ]),
  },
  {
    slug: "sample-garam-masala",
    category: "BLEND",
    nameEn: "SAMPLE-Garam Masala",
    nameHi: "SAMPLE-गरम मसाला",
    shortDescriptionEn: "SAMPLE-Warm everyday blend.",
    shortDescriptionHi: "SAMPLE-रोज़ के खाने का गरम मसाला।",
    howToUseEn: "SAMPLE-Add at the end of cooking.",
    howToUseHi: "SAMPLE-पकाने के आखिर में डालें।",
    sourcingLineEn: "SAMPLE-Blended in Hathras.",
    sourcingLineHi: "SAMPLE-हाथरस में मिलाया गया।",
    hsnCode: "SAMPLE-HSN-0000",
    ingredientsEn: "SAMPLE-Coriander, cumin, black pepper, cardamom, clove, cinnamon.",
    ingredientsHi: "SAMPLE-धनिया, जीरा, काली मिर्च, इलायची, लौंग, दालचीनी।",
    allergenNoteEn: NO_ALLERGEN_EN,
    allergenNoteHi: NO_ALLERGEN_HI,
    packs: packs("GARAM", [
      [50, 69, 79],
      [100, 129, 149],
    ]),
  },
  {
    slug: "sample-chana-masala",
    category: "BLEND",
    nameEn: "SAMPLE-Chana Masala",
    nameHi: "SAMPLE-चना मसाला",
    shortDescriptionEn: "SAMPLE-Tangy blend for chole.",
    shortDescriptionHi: "SAMPLE-छोलों के लिए चटपटा मसाला।",
    howToUseEn: "SAMPLE-Two teaspoons per 250 g chana.",
    howToUseHi: "SAMPLE-250 ग्राम चने में दो चम्मच।",
    sourcingLineEn: "SAMPLE-Blended in Hathras.",
    sourcingLineHi: "SAMPLE-हाथरस में मिलाया गया।",
    hsnCode: "SAMPLE-HSN-0000",
    ingredientsEn: "SAMPLE-Coriander, dry mango, cumin, chilli, black salt.",
    ingredientsHi: "SAMPLE-धनिया, अमचूर, जीरा, मिर्च, काला नमक।",
    allergenNoteEn: NO_ALLERGEN_EN,
    allergenNoteHi: NO_ALLERGEN_HI,
    packs: packs("CHANA", [
      [50, 59, 69],
      [100, 109, 129],
    ]),
  },
  {
    slug: "sample-sabzi-masala",
    category: "BLEND",
    nameEn: "SAMPLE-Sabzi Masala",
    nameHi: "SAMPLE-सब्ज़ी मसाला",
    shortDescriptionEn: "SAMPLE-All-round blend for dry and gravy sabzi.",
    shortDescriptionHi: "SAMPLE-सूखी और रसेदार सब्ज़ी के लिए मसाला।",
    howToUseEn: "SAMPLE-One teaspoon per 500 g vegetables.",
    howToUseHi: "SAMPLE-500 ग्राम सब्ज़ी में एक चम्मच।",
    sourcingLineEn: "SAMPLE-Blended in Hathras.",
    sourcingLineHi: "SAMPLE-हाथरस में मिलाया गया।",
    hsnCode: "SAMPLE-HSN-0000",
    ingredientsEn: "SAMPLE-Coriander, turmeric, chilli, cumin, fenugreek.",
    ingredientsHi: "SAMPLE-धनिया, हल्दी, मिर्च, जीरा, मेथी।",
    allergenNoteEn: NO_ALLERGEN_EN,
    allergenNoteHi: NO_ALLERGEN_HI,
    packs: packs("SABZI", [
      [50, 49, 59],
      [100, 89, 99],
    ]),
  },
  {
    slug: "sample-starter-combo",
    category: "COMBO",
    nameEn: "SAMPLE-Starter Combo",
    nameHi: "SAMPLE-स्टार्टर कॉम्बो",
    shortDescriptionEn: "SAMPLE-Three everyday masalas in one pack.",
    shortDescriptionHi: "SAMPLE-एक पैक में रोज़ के तीन मसाले।",
    howToUseEn: "SAMPLE-See each masala's own page.",
    howToUseHi: "SAMPLE-हर मसाले का अपना पेज देखें।",
    sourcingLineEn: "SAMPLE-Packed in Hathras.",
    sourcingLineHi: "SAMPLE-हाथरस में पैक किया गया।",
    hsnCode: "SAMPLE-HSN-0000",
    ingredientsEn: "SAMPLE-Turmeric; red chilli; coriander.",
    ingredientsHi: "SAMPLE-हल्दी; लाल मिर्च; धनिया।",
    allergenNoteEn: NO_ALLERGEN_EN,
    allergenNoteHi: NO_ALLERGEN_HI,
    // Combo stock and contents are task 2.2's.
    packs: packs("COMBO", [[300, 249, 299]]),
  },
];

// --- Content pages ----------------------------------------------------------

export const SAMPLE_PAGES = [
  {
    slug: "our-story",
    titleEn: "SAMPLE-Our story",
    titleHi: "SAMPLE-हमारी कहानी",
    bodyEn: "SAMPLE-Placeholder story text. The real story comes from Himanshu.",
    bodyHi: "SAMPLE-कहानी का नमूना पाठ। असली कहानी बाद में आएगी।",
  },
];

// --- Load it ----------------------------------------------------------------

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env first.");
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    const settings = SAMPLE_SETTINGS;
    for (const [key, value] of Object.entries(settings)) {
      await prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
    }

    for (const [index, sample] of SAMPLE_PRODUCTS.entries()) {
      const { packs: samplePacks, ...fields } = sample;
      const data = { ...fields, ...SAMPLE_LABEL, status: "PUBLISHED" as const, sortOrder: index, gstRate: 5, isVeg: true };
      const product = await prisma.product.upsert({
        where: { slug: sample.slug },
        update: data,
        create: data,
      });
      for (const [packIndex, pack] of samplePacks.entries()) {
        const packData = { ...pack, sortOrder: packIndex, productId: product.id };
        await prisma.packSize.upsert({ where: { sku: pack.sku }, update: packData, create: packData });
      }
    }

    for (const page of SAMPLE_PAGES) {
      const data = { ...page, status: "PUBLISHED" as const };
      await prisma.contentPage.upsert({ where: { slug: page.slug }, update: data, create: data });
    }

    console.log(
      `Seeded ${Object.keys(settings).length} settings, ${SAMPLE_PRODUCTS.length} products and ${SAMPLE_PAGES.length} page.`,
    );

    let created = 0;
    for (const sample of SAMPLE_ORDERS) {
      const exists = await prisma.payment.findUnique({
        where: { providerOrderId: sample.providerOrderId },
      });
      if (exists) continue;
      const { status, method, providerPaymentId, ...rest } = sample.payment;
      await prisma.order.create({
        data: {
          amountPaise: sample.amountPaise,
          status: sample.orderStatus,
          customerPhone: "SAMPLE-0000000001",
          note: "SAMPLE-seeded order",
          payments: {
            create: {
              provider: "mock",
              providerOrderId: sample.providerOrderId,
              providerPaymentId,
              status,
              method,
              amountPaise: sample.amountPaise,
              failureReason: "failureReason" in rest ? rest.failureReason : null,
              providerRefundId: "providerRefundId" in rest ? rest.providerRefundId : null,
              refundedAt: status === "refunded" ? new Date() : null,
            },
          },
        },
      });
      created += 1;
    }
    console.log(`Seeded ${created} sample orders (${SAMPLE_ORDERS.length - created} already there).`);
  } finally {
    await prisma.$disconnect();
  }
}

// Unit tests import the sample data above without loading it.
if (!process.env.VITEST) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

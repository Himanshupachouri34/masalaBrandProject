/**
 * Claims guard (task 1.3). Shop text may not say "organic" or "Jaivik", or
 * use the "Hathras Hing" GI name, unless an admin has recorded the
 * certificate or authorised-user status. Health claims are refused
 * outright: they need FSSAI approval, which no admin record stands in for.
 *
 * The word lists are a starting point for the food-law consultant to
 * check before launch. Matching ignores case, extra spaces and invisible
 * characters, so "Org\u200Banic" is caught too.
 */

export type GuardedClaim = "ORGANIC" | "GI_HATHRAS_HING" | "HEALTH";

interface Rule {
  claim: GuardedClaim;
  // English terms match whole words; Devanagari terms match anywhere.
  english: string[];
  hindi: string[];
}

const RULES: Rule[] = [
  {
    claim: "ORGANIC",
    english: ["organic", "organically", "jaivik", "jaiwik", "bio-organic"],
    hindi: ["जैविक", "ऑर्गेनिक", "आर्गेनिक", "ओर्गेनिक"],
  },
  {
    claim: "GI_HATHRAS_HING",
    english: ["hathras hing", "hathrasi hing", "hathras heeng", "hathras asafoetida"],
    hindi: ["हाथरस हींग", "हाथरसी हींग", "हाथरस की हींग"],
  },
  {
    claim: "HEALTH",
    english: [
      "cure",
      "cures",
      "heal",
      "heals",
      "healing",
      "treat",
      "treats",
      "treatment",
      "prevent",
      "prevents",
      "immunity",
      "immune",
      "detox",
      "weight loss",
      "anti-cancer",
      "anti-inflammatory",
      "diabetes",
      "cholesterol",
      "blood pressure",
      "medicinal",
      "medicine",
    ],
    hindi: ["इलाज", "रोग प्रतिरोधक", "इम्युनिटी", "इम्यूनिटी", "दवा", "औषधीय", "मधुमेह", "कोलेस्ट्रॉल"],
  },
];

function normalise(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "") // invisible characters
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const MATCHERS = RULES.map((rule) => ({
  claim: rule.claim,
  english: new RegExp(
    `(?<![a-z0-9])(?:${rule.english.map((w) => escapeRegExp(w).replace(/ /g, "\\s*")).join("|")})(?![a-z0-9])`,
    "i",
  ),
  hindi: rule.hindi.map((w) => normalise(w)),
}));

/** The guarded claims a piece of text makes. */
export function claimsIn(text: string): GuardedClaim[] {
  const clean = normalise(text);
  const found = new Set<GuardedClaim>();
  for (const m of MATCHERS) {
    if (m.english.test(clean) || m.hindi.some((w) => clean.includes(w))) found.add(m.claim);
  }
  return [...found];
}

export interface ClaimCheck {
  /** Field name → label, for the error message. */
  fields: Record<string, string>;
  values: Record<string, string>;
  /** Claims with a valid admin record (organic certificate, GI status). */
  approved: ReadonlySet<GuardedClaim>;
}

const CLAIM_REASON: Record<GuardedClaim, string> = {
  ORGANIC: "says organic or Jaivik, but no organic certificate is recorded",
  GI_HATHRAS_HING: "uses the Hathras Hing GI name, but no GI authorised-user status is recorded",
  HEALTH: "makes a health claim, which the site doesn't allow",
};

/** One readable line per refused field, or [] when all is fine. */
export function claimProblems({ fields, values, approved }: ClaimCheck): string[] {
  const problems: string[] = [];
  for (const [field, label] of Object.entries(fields)) {
    const claims = claimsIn(values[field] ?? "").filter((c) => c === "HEALTH" || !approved.has(c));
    for (const claim of claims) problems.push(`${label} ${CLAIM_REASON[claim]}`);
  }
  return problems;
}

/** Is an approval still in force on the given day? */
export function isApprovalValid(validUntil: Date | null, today: Date): boolean {
  if (!validUntil) return true;
  const end = Date.UTC(validUntil.getUTCFullYear(), validUntil.getUTCMonth(), validUntil.getUTCDate());
  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return end >= now;
}

/** Shop text fields on a product that the guard checks. */
export const PRODUCT_CLAIM_FIELDS: Record<string, string> = {
  nameEn: "Name (English)",
  nameHi: "Name (Hindi)",
  shortDescriptionEn: "Short description (English)",
  shortDescriptionHi: "Short description (Hindi)",
  howToUseEn: "How to use (English)",
  howToUseHi: "How to use (Hindi)",
  sourcingLineEn: "Sourcing line (English)",
  sourcingLineHi: "Sourcing line (Hindi)",
  ingredientsEn: "Ingredients (English)",
  ingredientsHi: "Ingredients (Hindi)",
  allergenNoteEn: "Allergen note (English)",
  allergenNoteHi: "Allergen note (Hindi)",
};

export const PAGE_CLAIM_FIELDS: Record<string, string> = {
  titleEn: "Title (English)",
  titleHi: "Title (Hindi)",
  bodyEn: "Text (English)",
  bodyHi: "Text (Hindi)",
};

export type Badge = "VEG" | "ORGANIC_CERTIFIED" | "GI_HATHRAS_HING";

/**
 * Badges come only from recorded facts: the veg flag and valid approvals.
 * There is no free-text badge.
 */
export function factualBadges(isVeg: boolean, approved: ReadonlySet<GuardedClaim>): Badge[] {
  const badges: Badge[] = [];
  if (isVeg) badges.push("VEG");
  if (approved.has("ORGANIC")) badges.push("ORGANIC_CERTIFIED");
  if (approved.has("GI_HATHRAS_HING")) badges.push("GI_HATHRAS_HING");
  return badges;
}

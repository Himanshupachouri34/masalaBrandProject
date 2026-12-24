import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  claimProblems,
  claimsIn,
  isApprovalValid,
  PAGE_CLAIM_FIELDS,
  PRODUCT_CLAIM_FIELDS,
  type GuardedClaim,
} from "./claims";
import { missingLabelFields, publishBlockedMessage } from "./label-rules";
import type { ClaimApprovalInput, ContentPageInput, PackSizeInput, ProductInput } from "./validation";

/**
 * Database reads and writes for the admin screens. Callers check that the
 * user is signed in and validate input first (see app/admin/actions.ts).
 */

export type WriteResult = { ok: true; id: string } | { ok: false; error: string };

function friendlyError(error: unknown, uniqueMessage: string): WriteResult {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return { ok: false, error: uniqueMessage };
    if (error.code === "P2025") return { ok: false, error: "That item no longer exists" };
  }
  throw error;
}

/** Claims with a valid record for this product (or brand-wide when null). */
export async function approvedClaims(productId: string | null): Promise<Set<GuardedClaim>> {
  const rows = await getPrisma().claimApproval.findMany({
    where: productId ? { OR: [{ productId }, { productId: null }] } : { productId: null },
    select: { kind: true, validUntil: true },
  });
  const today = new Date();
  return new Set(rows.filter((r) => isApprovalValid(r.validUntil, today)).map((r) => r.kind));
}

async function productClaimError(productId: string | null, input: ProductInput): Promise<string | null> {
  const problems = claimProblems({
    fields: PRODUCT_CLAIM_FIELDS,
    values: input as unknown as Record<string, string>,
    approved: await approvedClaims(productId),
  });
  return problems.length > 0 ? problems.join(". ") : null;
}

export function listProductsForAdmin() {
  return getPrisma().product.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    include: { packSizes: { orderBy: [{ sortOrder: "asc" }, { grams: "asc" }] } },
  });
}

export function getProductForAdmin(id: string) {
  return getPrisma().product.findUnique({
    where: { id },
    include: {
      packSizes: { orderBy: [{ sortOrder: "asc" }, { grams: "asc" }] },
      claimApprovals: { orderBy: { createdAt: "asc" } },
    },
  });
}

export async function createProduct(input: ProductInput): Promise<WriteResult> {
  // A new product has no pack sizes yet, so it can't be published (1.2).
  if (input.status === "PUBLISHED") {
    return { ok: false, error: publishBlockedMessage(missingLabelFields(input, 0)) };
  }
  // Claims guard (1.3). A new product can only lean on brand-wide records.
  const claimError = await productClaimError(null, input);
  if (claimError) return { ok: false, error: claimError };
  try {
    const product = await getPrisma().product.create({ data: input });
    return { ok: true, id: product.id };
  } catch (error) {
    return friendlyError(error, "Another product already uses that web address name");
  }
}

export async function updateProduct(id: string, input: ProductInput): Promise<WriteResult> {
  if (input.status === "PUBLISHED") {
    const packSizeCount = await getPrisma().packSize.count({ where: { productId: id } });
    const missing = missingLabelFields(input, packSizeCount);
    if (missing.length > 0) return { ok: false, error: publishBlockedMessage(missing) };
  }
  const claimError = await productClaimError(id, input);
  if (claimError) return { ok: false, error: claimError };
  try {
    await getPrisma().product.update({ where: { id }, data: input });
    return { ok: true, id };
  } catch (error) {
    return friendlyError(error, "Another product already uses that web address name");
  }
}

function packSizeData(input: PackSizeInput) {
  return {
    sku: input.sku,
    grams: input.grams,
    pricePaise: input.price,
    mrpPaise: input.mrp,
    stock: input.stock,
    sortOrder: input.sortOrder,
  };
}

const PACK_UNIQUE = "That SKU or pack size is already in use";

export async function addPackSize(productId: string, input: PackSizeInput): Promise<WriteResult> {
  try {
    const pack = await getPrisma().packSize.create({
      data: { ...packSizeData(input), productId },
    });
    return { ok: true, id: pack.id };
  } catch (error) {
    return friendlyError(error, PACK_UNIQUE);
  }
}

export async function updatePackSize(
  productId: string,
  packId: string,
  input: PackSizeInput,
): Promise<WriteResult> {
  try {
    // Scoped to the product so a form can't edit another product's pack.
    const { count } = await getPrisma().packSize.updateMany({
      where: { id: packId, productId },
      data: packSizeData(input),
    });
    return count === 1 ? { ok: true, id: packId } : { ok: false, error: "That pack size no longer exists" };
  } catch (error) {
    return friendlyError(error, PACK_UNIQUE);
  }
}

export async function deletePackSize(productId: string, packId: string): Promise<WriteResult> {
  return getPrisma().$transaction(async (tx): Promise<WriteResult> => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { status: true, _count: { select: { packSizes: true } } },
    });
    // A published product must keep a pack size, for its net quantity and MRP (1.2).
    if (product?.status === "PUBLISHED" && product._count.packSizes <= 1) {
      return { ok: false, error: "A published product needs at least one pack size. Make it a draft first." };
    }
    const { count } = await tx.packSize.deleteMany({ where: { id: packId, productId } });
    return count === 1 ? { ok: true, id: packId } : { ok: false, error: "That pack size no longer exists" };
  });
}

export function listContentPagesForAdmin() {
  return getPrisma().contentPage.findMany({ orderBy: { slug: "asc" } });
}

export function getContentPageForAdmin(id: string) {
  return getPrisma().contentPage.findUnique({ where: { id } });
}

async function pageClaimError(input: ContentPageInput): Promise<string | null> {
  const problems = claimProblems({
    fields: PAGE_CLAIM_FIELDS,
    values: input as unknown as Record<string, string>,
    approved: await approvedClaims(null),
  });
  return problems.length > 0 ? problems.join(". ") : null;
}

export async function createContentPage(input: ContentPageInput): Promise<WriteResult> {
  const claimError = await pageClaimError(input);
  if (claimError) return { ok: false, error: claimError };
  try {
    const page = await getPrisma().contentPage.create({ data: input });
    return { ok: true, id: page.id };
  } catch (error) {
    return friendlyError(error, "Another page already uses that web address name");
  }
}

export async function updateContentPage(id: string, input: ContentPageInput): Promise<WriteResult> {
  const claimError = await pageClaimError(input);
  if (claimError) return { ok: false, error: claimError };
  try {
    await getPrisma().contentPage.update({ where: { id }, data: input });
    return { ok: true, id };
  } catch (error) {
    return friendlyError(error, "Another page already uses that web address name");
  }
}

// --- Claim approvals (1.3) ---------------------------------------------------

export function listBrandApprovals() {
  return getPrisma().claimApproval.findMany({ where: { productId: null }, orderBy: { createdAt: "asc" } });
}

export async function addClaimApproval(
  productId: string | null,
  input: ClaimApprovalInput,
): Promise<WriteResult> {
  try {
    const row = await getPrisma().claimApproval.create({ data: { ...input, productId } });
    return { ok: true, id: row.id };
  } catch (error) {
    return friendlyError(error, "That record already exists");
  }
}

const PRODUCT_TEXT = Object.keys(PRODUCT_CLAIM_FIELDS) as Array<keyof typeof PRODUCT_CLAIM_FIELDS>;
const PAGE_TEXT = Object.keys(PAGE_CLAIM_FIELDS) as Array<keyof typeof PAGE_CLAIM_FIELDS>;

/**
 * Removes a record, unless shop text still relies on it: the wording has to
 * go first, so nothing is left making a claim without proof.
 */
export async function deleteClaimApproval(id: string, productId: string | null): Promise<WriteResult> {
  const prisma = getPrisma();
  const approval = await prisma.claimApproval.findFirst({ where: { id, productId } });
  if (!approval) return { ok: false, error: "That record no longer exists" };

  const others = await prisma.claimApproval.findMany({
    where: { kind: approval.kind, id: { not: id } },
    select: { productId: true, validUntil: true },
  });
  const today = new Date();
  const stillCovered = (pid: string | null) =>
    others.some((o) => (o.productId === null || o.productId === pid) && isApprovalValid(o.validUntil, today));

  const products = await prisma.product.findMany({ where: productId ? { id: productId } : {} });
  const users = products
    .filter((p) => !stillCovered(p.id))
    .filter((p) => {
      const record = p as unknown as Record<string, string>;
      return PRODUCT_TEXT.some((f) => claimsIn(record[f] ?? "").includes(approval.kind));
    })
    .map((p) => p.nameEn);

  if (!productId && !stillCovered(null)) {
    const pages = await prisma.contentPage.findMany();
    for (const page of pages) {
      const record = page as unknown as Record<string, string>;
      if (PAGE_TEXT.some((f) => claimsIn(record[f] ?? "").includes(approval.kind))) users.push(page.titleEn);
    }
  }

  if (users.length > 0) {
    return { ok: false, error: `Remove the claim from these first: ${users.join(", ")}` };
  }
  await prisma.claimApproval.delete({ where: { id } });
  return { ok: true, id };
}

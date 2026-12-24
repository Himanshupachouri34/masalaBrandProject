import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import type { ContentPageInput, PackSizeInput, ProductInput } from "./validation";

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
    },
  });
}

export async function createProduct(input: ProductInput): Promise<WriteResult> {
  try {
    const product = await getPrisma().product.create({ data: input });
    return { ok: true, id: product.id };
  } catch (error) {
    return friendlyError(error, "Another product already uses that web address name");
  }
}

export async function updateProduct(id: string, input: ProductInput): Promise<WriteResult> {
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
  const { count } = await getPrisma().packSize.deleteMany({ where: { id: packId, productId } });
  return count === 1 ? { ok: true, id: packId } : { ok: false, error: "That pack size no longer exists" };
}

export function listContentPagesForAdmin() {
  return getPrisma().contentPage.findMany({ orderBy: { slug: "asc" } });
}

export function getContentPageForAdmin(id: string) {
  return getPrisma().contentPage.findUnique({ where: { id } });
}

export async function createContentPage(input: ContentPageInput): Promise<WriteResult> {
  try {
    const page = await getPrisma().contentPage.create({ data: input });
    return { ok: true, id: page.id };
  } catch (error) {
    return friendlyError(error, "Another page already uses that web address name");
  }
}

export async function updateContentPage(id: string, input: ContentPageInput): Promise<WriteResult> {
  try {
    await getPrisma().contentPage.update({ where: { id }, data: input });
    return { ok: true, id };
  } catch (error) {
    return friendlyError(error, "Another page already uses that web address name");
  }
}

"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  addClaimApproval,
  addPackSize,
  createContentPage,
  createProduct,
  deleteClaimApproval,
  deletePackSize,
  updateContentPage,
  updatePackSize,
  updateProduct,
} from "@/lib/catalog/admin-repo";
import { CATALOG_TAG, CONTENT_TAG } from "@/lib/catalog/tags";
import {
  claimApprovalInputSchema,
  contentPageInputSchema,
  firstIssue,
  formToObject,
  packSizeInputSchema,
  productInputSchema,
} from "@/lib/catalog/validation";
import {
  endAdminSession,
  getAdminConfig,
  requireAdmin,
  startAdminSession,
} from "@/lib/admin/session";
import { passwordMatches } from "@/lib/admin/token";
import { saveImage } from "@/lib/media/storage";

// Every action checks the admin session first: Server Actions can be
// called by a direct POST, not only from our forms.

function back(path: string, params: Record<string, string>): never {
  const query = new URLSearchParams(params).toString();
  redirect(query ? `${path}?${query}` : path);
}

function stringField(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

export async function signIn(form: FormData): Promise<void> {
  const config = getAdminConfig();
  if (!config) back("/admin/login", { error: "Admin sign-in is not set up in .env" });
  if (!passwordMatches(stringField(form, "password"), config.password)) {
    back("/admin/login", { error: "That password isn't right" });
  }
  await startAdminSession();
  redirect("/admin");
}

export async function signOut(): Promise<void> {
  await endAdminSession();
  redirect("/admin/login");
}

/** Uploads any new photos in the form and puts their URLs in the fields. */
async function withUploadedPhotos(
  form: FormData,
  values: Record<string, string>,
): Promise<{ values: Record<string, string> } | { error: string }> {
  for (const [fileField, urlField] of [
    ["photoFile", "photoUrl"],
    ["labelPhotoFile", "labelPhotoUrl"],
  ] as const) {
    const file = form.get(fileField);
    if (file instanceof File && file.size > 0) {
      const saved = await saveImage(file);
      if (!saved.ok) return { error: saved.error };
      values[urlField] = saved.url;
    }
  }
  return { values };
}

export async function saveProduct(form: FormData): Promise<void> {
  await requireAdmin();
  const id = stringField(form, "id");
  const formPath = id ? `/admin/products/${id}` : "/admin/products/new";

  const uploaded = await withUploadedPhotos(form, formToObject(form));
  if ("error" in uploaded) back(formPath, { error: uploaded.error });

  const parsed = productInputSchema.safeParse(uploaded.values);
  if (!parsed.success) back(formPath, { error: firstIssue(parsed.error) });

  const result = id ? await updateProduct(id, parsed.data) : await createProduct(parsed.data);
  if (!result.ok) back(formPath, { error: result.error });

  updateTag(CATALOG_TAG);
  back(`/admin/products/${result.id}`, { saved: "1" });
}

export async function savePackSize(form: FormData): Promise<void> {
  await requireAdmin();
  const productId = stringField(form, "productId");
  const packId = stringField(form, "packId");
  const formPath = `/admin/products/${productId}`;

  const parsed = packSizeInputSchema.safeParse(formToObject(form));
  if (!parsed.success) back(formPath, { error: firstIssue(parsed.error) });

  const result = packId
    ? await updatePackSize(productId, packId, parsed.data)
    : await addPackSize(productId, parsed.data);
  if (!result.ok) back(formPath, { error: result.error });

  updateTag(CATALOG_TAG);
  back(formPath, { saved: "1" });
}

export async function removePackSize(form: FormData): Promise<void> {
  await requireAdmin();
  const productId = stringField(form, "productId");
  const result = await deletePackSize(productId, stringField(form, "packId"));
  if (!result.ok) back(`/admin/products/${productId}`, { error: result.error });

  updateTag(CATALOG_TAG);
  back(`/admin/products/${productId}`, { saved: "1" });
}

export async function saveContentPage(form: FormData): Promise<void> {
  await requireAdmin();
  const id = stringField(form, "id");
  const formPath = id ? `/admin/content/${id}` : "/admin/content/new";

  const parsed = contentPageInputSchema.safeParse(formToObject(form));
  if (!parsed.success) back(formPath, { error: firstIssue(parsed.error) });

  const result = id
    ? await updateContentPage(id, parsed.data)
    : await createContentPage(parsed.data);
  if (!result.ok) back(formPath, { error: result.error });

  updateTag(CONTENT_TAG);
  back(`/admin/content/${result.id}`, { saved: "1" });
}

/** Records an organic certificate or GI authorised-user status (1.3). */
export async function saveClaimApproval(form: FormData): Promise<void> {
  await requireAdmin();
  const productId = stringField(form, "productId") || null;
  const formPath = productId ? `/admin/products/${productId}` : "/admin/claims";

  const parsed = claimApprovalInputSchema.safeParse(formToObject(form));
  if (!parsed.success) back(formPath, { error: firstIssue(parsed.error) });

  const result = await addClaimApproval(productId, parsed.data);
  if (!result.ok) back(formPath, { error: result.error });

  updateTag(CATALOG_TAG);
  back(formPath, { saved: "1" });
}

export async function removeClaimApproval(form: FormData): Promise<void> {
  await requireAdmin();
  const productId = stringField(form, "productId") || null;
  const formPath = productId ? `/admin/products/${productId}` : "/admin/claims";

  const result = await deleteClaimApproval(stringField(form, "approvalId"), productId);
  if (!result.ok) back(formPath, { error: result.error });

  updateTag(CATALOG_TAG);
  back(formPath, { saved: "1" });
}

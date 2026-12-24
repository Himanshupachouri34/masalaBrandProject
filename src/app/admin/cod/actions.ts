"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { COD_SETTING_KEYS } from "@/lib/checkout/cod";
import { getPrisma } from "@/lib/db/prisma";
import { rupeesToPaise } from "@/lib/settings/rupees";

/** Saves COD settings. COD stays off unless the box is ticked here. Admin sign-in comes with F3. */
export async function saveCodSettings(formData: FormData): Promise<void> {
  const enabled = formData.get("enabled") === "on";
  const fee = rupeesToPaise(String(formData.get("fee") ?? ""));
  const cap = rupeesToPaise(String(formData.get("cap") ?? ""));
  const blockedText = String(formData.get("blocked") ?? "");
  const blocked = blockedText.split(/[\s,]+/).filter(Boolean);

  if (fee === null || cap === null || blocked.some((code) => !/^[1-9]\d{5}$/.test(code))) {
    redirect("/admin/cod?error=1");
  }

  const values: Record<string, string> = {
    [COD_SETTING_KEYS.enabled]: String(enabled),
    [COD_SETTING_KEYS.feePaise]: String(fee),
    [COD_SETTING_KEYS.maxOrderPaise]: String(cap),
    [COD_SETTING_KEYS.blockedPincodes]: [...new Set(blocked)].join(","),
  };
  const prisma = getPrisma();
  await prisma.$transaction(
    Object.entries(values).map(([key, value]) =>
      prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } }),
    ),
  );

  revalidatePath("/", "layout");
  redirect("/admin/cod?saved=1");
}

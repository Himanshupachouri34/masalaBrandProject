"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SHIPPING_SETTING_KEYS } from "@/lib/cart/settings";
import { getPrisma } from "@/lib/db/prisma";
import { rupeesToPaise } from "@/lib/settings/rupees";

/**
 * Saves the free-shipping threshold and the shipping fee. A blank threshold
 * turns free shipping off. Admin sign-in comes with F3.
 */
export async function saveShippingSettings(formData: FormData): Promise<void> {
  const thresholdText = String(formData.get("threshold") ?? "").trim();
  const feeText = String(formData.get("fee") ?? "").trim();

  const threshold = thresholdText === "" ? 0 : rupeesToPaise(thresholdText);
  const fee = rupeesToPaise(feeText);
  if (threshold === null || fee === null) {
    redirect("/admin/shipping?error=amount");
  }

  const prisma = getPrisma();
  await prisma.$transaction([
    prisma.siteSetting.upsert({
      where: { key: SHIPPING_SETTING_KEYS.freeShippingThreshold },
      update: { value: String(threshold) },
      create: { key: SHIPPING_SETTING_KEYS.freeShippingThreshold, value: String(threshold) },
    }),
    prisma.siteSetting.upsert({
      where: { key: SHIPPING_SETTING_KEYS.shippingFee },
      update: { value: String(fee) },
      create: { key: SHIPPING_SETTING_KEYS.shippingFee, value: String(fee) },
    }),
  ]);

  revalidatePath("/", "layout");
  redirect("/admin/shipping?saved=1");
}

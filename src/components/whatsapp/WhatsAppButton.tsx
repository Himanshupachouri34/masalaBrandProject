import { connection } from "next/server";
import { getSiteSetting } from "@/lib/settings/site-settings";
import { whatsappDigits } from "@/lib/whatsapp";
import { WhatsAppLink } from "./WhatsAppLink";

/**
 * Floating "Chat on WhatsApp" button for every shop page (task 5.1).
 * The number is the whatsappNumber site setting, so admins can change it
 * without a developer. Render it inside <Suspense>: it reads the database
 * at request time, so the rest of the page can still be prerendered.
 */
export async function WhatsAppButton() {
  await connection();
  const [number, brandName] = await Promise.all([
    getSiteSetting("whatsappNumber"),
    getSiteSetting("brandName"),
  ]);
  if (!number || !whatsappDigits(number)) return null;
  return <WhatsAppLink number={number} brandName={brandName ?? ""} />;
}

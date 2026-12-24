/**
 * WhatsApp click-to-chat links (task 5.1).
 *
 * We link to wa.me instead of loading a chat widget: it opens the WhatsApp
 * app on Android and iPhone (and WhatsApp Web on a laptop) and adds no
 * third-party script to the page.
 */

/**
 * Turns a stored number such as "SAMPLE-919000000000" or "+91 90000 00000"
 * into the digits wa.me expects (country code first, no "+").
 * Returns null when what is left can't be a phone number.
 */
export function whatsappDigits(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

/**
 * True for a placeholder number from the seed file ("SAMPLE-…"). Its
 * digits may still belong to a real person, so it must never become a
 * wa.me link.
 */
export function isSampleNumber(raw: string): boolean {
  return /^\s*SAMPLE-/i.test(raw);
}

/**
 * Builds a wa.me link with the message already typed in. Returns null for
 * a sample number (see sampleChatPath) or one that can't be a phone number.
 */
export function whatsappUrl(rawNumber: string, message: string): string | null {
  if (isSampleNumber(rawNumber)) return null;
  const digits = whatsappDigits(rawNumber);
  if (!digits) return null;
  const text = message.trim();
  // encodeURIComponent (not URLSearchParams) so spaces become %20, not "+",
  // which some WhatsApp versions show literally.
  return text ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/${digits}`;
}

/**
 * Where the button points while the number is a sample: a local page that
 * shows the message the button would send, so the button can be tested
 * without messaging anyone.
 */
export function sampleChatPath(locale: string, message: string): string {
  const text = message.trim();
  const path = `/${encodeURIComponent(locale)}/sample-whatsapp`;
  return text ? `${path}?text=${encodeURIComponent(text)}` : path;
}

/** The button's link: wa.me for a real number, the local page for a sample. */
export function chatHref(rawNumber: string, message: string, locale: string): string | null {
  if (isSampleNumber(rawNumber)) {
    return whatsappDigits(rawNumber) ? sampleChatPath(locale, message) : null;
  }
  return whatsappUrl(rawNumber, message);
}

/**
 * The page name to mention in the message, taken from the page's <title>.
 * Pages set titles like "Haldi (Turmeric) | SAMPLE-Masala Co."; we keep
 * the part before the last " | ". A title that is only the brand name
 * (the home page) gives null, so the message uses its generic wording.
 */
export function pageNameFromTitle(title: string, brandName: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return null;
  const cut = trimmed.lastIndexOf(" | ");
  const name = (cut === -1 ? trimmed : trimmed.slice(0, cut)).trim();
  if (!name || name === brandName.trim()) return null;
  return name;
}

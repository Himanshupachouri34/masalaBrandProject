/**
 * The WhatsApp help link on batch pages (task 3.3).
 *
 * Follows the rules of the WhatsApp button in task 5.1 (PR #5): a sample
 * number ("SAMPLE-...") never becomes a wa.me link, because its digits may
 * belong to a real person; it points at the local sample chat page instead.
 * TODO(5.1): use chatHref() from src/lib/whatsapp.ts once PR #5 is merged.
 */
export function batchHelpHref(rawNumber: string | null | undefined, message: string, locale: string): string | null {
  const raw = rawNumber ?? "";
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  const text = encodeURIComponent(message.trim());
  if (/^\s*SAMPLE-/i.test(raw)) {
    return `/${encodeURIComponent(locale)}/sample-whatsapp?text=${text}`;
  }
  return `https://wa.me/${digits}?text=${text}`;
}

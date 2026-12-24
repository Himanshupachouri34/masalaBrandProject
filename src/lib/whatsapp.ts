/**
 * A wa.me chat link with a prefilled message. The number may carry a
 * SAMPLE- prefix or spaces in the dummy build; only its digits are used.
 * Returns null when there is no usable number.
 */
export function whatsappHref(number: string | null | undefined, text?: string): string | null {
  const digits = (number ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${query}`;
}

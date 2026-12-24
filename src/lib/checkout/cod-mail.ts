import { getMailer, type Mailer, type MailMessage } from "@/lib/mail";
import type { CodCodeSender } from "./cod";

/**
 * The COD confirmation email (task 2.7): the 6-digit code the shopper enters
 * before a COD order is dispatched. Goes to Mailpit, the local mail catcher,
 * through the app's mailer (getMailer(), with its sample-address guard).
 */
const TEXT = {
  en: {
    subject: (ref: string) => `Confirm your cash on delivery order ${ref}`,
    body: (name: string, ref: string, code: string) =>
      `Hi ${name},\n\nTo confirm cash on delivery for order ${ref}, enter this code: ${code}\n\n` +
      `We dispatch the order once it is confirmed. If you didn't place this order, ignore this email.`,
  },
  hi: {
    subject: (ref: string) => `अपना कैश ऑन डिलीवरी ऑर्डर ${ref} पक्का करें`,
    body: (name: string, ref: string, code: string) =>
      `नमस्ते ${name},\n\nऑर्डर ${ref} के लिए कैश ऑन डिलीवरी पक्का करने को यह कोड डालें: ${code}\n\n` +
      `पक्का होने के बाद ही ऑर्डर भेजा जाएगा। अगर यह ऑर्डर आपने नहीं किया, तो यह ईमेल अनदेखा करें।`,
  },
} as const;

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function renderCodCodeEmail(
  to: { email: string; name: string; locale: "en" | "hi" },
  orderReference: string,
  code: string,
): MailMessage {
  const t = TEXT[to.locale];
  const text = `${t.body(to.name, orderReference, code)}\n\n-- SAMPLE: local dummy build, not a real order.`;
  const html = `<!doctype html><html lang="${to.locale}"><body style="font-family: sans-serif; line-height: 1.5;">${text
    .split("\n\n")
    .map((part) => `<p>${escapeHtml(part).replaceAll("\n", "<br>")}</p>`)
    .join("")}</body></html>`;
  return { to: to.email, subject: t.subject(orderReference), text, html };
}

export function createCodCodeSender(mailer: Mailer): CodCodeSender {
  return {
    async send(to, orderReference, code) {
      await mailer.send(renderCodCodeEmail(to, orderReference, code));
    },
  };
}

/** Server only: the app's COD code sender, through getMailer(). */
export function getCodCodeSender(): CodCodeSender {
  return createCodCodeSender(getMailer());
}

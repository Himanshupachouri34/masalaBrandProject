import { createTranslator } from "next-intl";
import type { MailMessage } from "@/lib/mail/types";
import { formatInr } from "@/lib/money/gst";
import en from "../../../messages/en.json";
import hi from "../../../messages/hi.json";
import type { OrderEmailOrder, OrderEmailShipment } from "./types";

const MESSAGES = { en, hi } as const;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** The shop's own tracking page, in the customer's language (task 5.3). */
export function trackingPageLink(siteUrl: string, order: Pick<OrderEmailOrder, "locale">): string {
  return new URL(`/${order.locale}/track`, siteUrl).toString();
}

type Block = { text: string; link?: { href: string; label: string } };

function layout(order: OrderEmailOrder, blocks: Block[], sampleNotice: string): Pick<MailMessage, "text" | "html"> {
  const text = [
    ...blocks.flatMap((b) => (b.link ? [b.text, `${b.link.label}: ${b.link.href}`, ""] : [b.text, ""])),
    `-- ${sampleNotice}`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="${order.locale}">
<body style="font-family: sans-serif; line-height: 1.5; max-width: 32rem;">
${blocks
  .map(
    (b) =>
      `<p>${escapeHtml(b.text)}${
        b.link ? `<br><a href="${escapeHtml(b.link.href)}">${escapeHtml(b.link.label)}</a>` : ""
      }</p>`,
  )
  .join("\n")}
<p style="font-size: 0.85em; color: #666;">${escapeHtml(sampleNotice)}</p>
</body>
</html>`;
  return { text, html };
}

function translator(order: OrderEmailOrder, namespace: "Emails.orderConfirmation" | "Emails.orderDispatched") {
  const messages = MESSAGES[order.locale];
  return {
    t: createTranslator({ locale: order.locale, messages, namespace }),
    brand: messages.Home.title,
  };
}

function greeting(t: (key: "greeting" | "greetingNoName", values?: { name: string }) => string, order: OrderEmailOrder) {
  const name = order.customerName?.trim();
  return name ? t("greeting", { name }) : t("greetingNoName");
}

/** Order confirmation: sent once the payment has gone through. */
export function renderConfirmationEmail(order: OrderEmailOrder, siteUrl: string): Omit<MailMessage, "to"> {
  const { t, brand } = translator(order, "Emails.orderConfirmation");
  const amount = formatInr(order.amountPaise, order.locale);
  return {
    subject: t("subject", { reference: order.reference }),
    ...layout(
      order,
      [
        { text: greeting(t, order) },
        { text: t("body", { reference: order.reference, amount }) },
        { text: t("invoice") },
        { text: t("next"), link: { href: trackingPageLink(siteUrl, order), label: t("trackCta") } },
        { text: t("signOff", { brand }) },
      ],
      t("sampleNotice"),
    ),
  };
}

/** Dispatch: sent when the parcel is booked with the courier. */
export function renderDispatchEmail(
  order: OrderEmailOrder,
  shipment: OrderEmailShipment,
  siteUrl: string,
): Omit<MailMessage, "to"> {
  const { t, brand } = translator(order, "Emails.orderDispatched");
  return {
    subject: t("subject", { reference: order.reference }),
    ...layout(
      order,
      [
        { text: greeting(t, order) },
        { text: t("body", { reference: order.reference, courier: shipment.courierName, awb: shipment.awb }) },
        { text: t("trackHere"), link: { href: trackingPageLink(siteUrl, order), label: t("trackCta") } },
        { text: t("courierPage"), link: { href: shipment.trackingUrl, label: t("courierCta") } },
        { text: t("signOff", { brand }) },
      ],
      t("sampleNotice"),
    ),
  };
}

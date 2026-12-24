import { formatInr } from "@/lib/money/gst";
import type { Shipment, ShippingLabel, TrackingStatus } from "./types";

/**
 * The mock courier's own pages: the tracking page its link opens and the
 * label the packer prints. A real aggregator has its own versions, so
 * these are plain HTML, outside the shop's design and languages.
 */

const STATUS_TEXT: Record<TrackingStatus, string> = {
  created: "Shipment booked",
  picked_up: "Picked up",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  returned: "Returned to sender",
};

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 0 auto; max-width: 40rem; padding: 1rem; color: #222; }
  .sample { background: #fde68a; padding: .5rem; font-weight: 700; border-radius: .25rem; }
  ol { padding-left: 1.25rem; } li { margin: .5rem 0; }
  .label { border: 2px solid #000; padding: 1rem; max-width: 24rem; }
  .awb { font: 700 1.5rem monospace; letter-spacing: .1em; }
  @media print { .no-print { display: none; } }
</style>
</head>
<body>
<p class="sample">SAMPLE: mock courier for the local dummy build. Not a real shipment.</p>
${body}
</body>
</html>`;
}

const when = (date: Date) =>
  date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export function renderTrackingPage(shipment: Shipment): string {
  const events = [...shipment.events]
    .reverse()
    .map(
      (event) =>
        `<li><strong>${STATUS_TEXT[event.status]}</strong><br>${escapeHtml(event.location)} · ${when(event.at)}</li>`,
    )
    .join("\n");
  return page(
    `Tracking ${shipment.awb}`,
    `<h1>${escapeHtml(shipment.courierName)} tracking</h1>
<p>AWB <span class="awb">${escapeHtml(shipment.awb)}</span></p>
<ol>${events}</ol>`,
  );
}

function address(a: ShippingLabel["to"]): string {
  return [a.name, ...a.lines, a.pincode, `Phone ${a.phone}`].map(escapeHtml).join("<br>");
}

export function renderLabelPage(label: ShippingLabel): string {
  const payment =
    label.codAmount > 0 ? `COLLECT ${escapeHtml(formatInr(label.codAmount))} (cash on delivery)` : "PREPAID";
  return page(
    `Label ${label.awb}`,
    `<div class="label">
<p>${escapeHtml(label.courierName)} · ${escapeHtml(label.serviceName)}</p>
<p class="awb">${escapeHtml(label.awb)}</p>
<p><strong>To</strong><br>${address(label.to)}</p>
<p><strong>From</strong><br>${address(label.from)}</p>
<p>Order ${escapeHtml(label.orderNumber)} · ${label.weightGrams} g · ${payment}</p>
<p>Booked ${when(label.createdAt)}</p>
</div>
<p class="no-print"><button onclick="window.print()">Print label</button></p>`,
  );
}

export function htmlResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}

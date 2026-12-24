import QRCode from "qrcode";
import { getEnv } from "@/lib/env";

/**
 * Link printed into a pack's QR code, pointing at the public batch page.
 * The base comes from QR_BASE_URL so it can move from localhost to the
 * live domain without code changes.
 */
export function batchUrl(batchCode: string, baseUrl: string = getEnv().QR_BASE_URL): string {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(`batch/${encodeURIComponent(batchCode)}`, base).toString();
}

/**
 * Medium error correction survives a scuffed or slightly creased pack
 * label; the 4-module quiet zone is the size scanners expect.
 */
const QR_OPTIONS = { errorCorrectionLevel: "M", margin: 4 } as const;

/** The batch QR code as an SVG file, for print artwork at any size. */
export function batchQrSvg(batchCode: string, baseUrl?: string): Promise<string> {
  return QRCode.toString(batchUrl(batchCode, baseUrl), { ...QR_OPTIONS, type: "svg" });
}

/** The batch QR code as a 1024 px PNG file. */
export function batchQrPng(batchCode: string, baseUrl?: string): Promise<Buffer> {
  return QRCode.toBuffer(batchUrl(batchCode, baseUrl), { ...QR_OPTIONS, type: "png", width: 1024 });
}

/** True when the QR base only works on this laptop, so a phone can't open it. */
export function isLaptopOnlyBase(baseUrl: string = getEnv().QR_BASE_URL): boolean {
  const { hostname } = new URL(baseUrl);
  return hostname === "localhost" || hostname === "[::1]" || hostname.startsWith("127.");
}

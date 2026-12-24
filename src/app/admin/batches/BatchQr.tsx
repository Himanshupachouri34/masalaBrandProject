import { batchUrl, isLaptopOnlyBase } from "@/lib/qr";

/** QR section of the batch edit screen (task 3.2). */
export function BatchQr({ code }: { code: string }) {
  const encoded = encodeURIComponent(code);
  const href = `/admin/batches/${encoded}/qr`;
  const address = batchUrl(code);

  return (
    <section className="mt-8 border-t border-foreground/15 pt-6">
      <h2 className="text-lg font-semibold">QR code for the pack</h2>
      <p className="mt-1 text-sm">
        It opens <code className="break-all">{address}</code>, this batch&apos;s fixed address. For production
        only the domain changes (QR_BASE_URL in .env).
      </p>
      {isLaptopOnlyBase() && (
        <p role="note" className="mt-2 rounded-md border border-accent/40 bg-accent/10 p-3 text-sm">
          QR_BASE_URL points at this laptop only, so a phone can&apos;t open the code. To scan from a phone on
          the same Wi-Fi, set QR_BASE_URL to your laptop&apos;s local address, such as
          http://192.168.1.20:3000, and restart the site.
        </p>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- generated on request, not a static image */}
      <img src={`${href}?format=svg`} alt={`QR code for batch ${code}`} width={240} height={240} className="mt-4 bg-white" />
      <p className="mt-3 flex flex-wrap gap-3">
        <a className="min-h-12 rounded-md border border-foreground/30 px-4 py-3" href={`${href}?format=svg&download=1`}>
          Download SVG (for print)
        </a>
        <a className="min-h-12 rounded-md border border-foreground/30 px-4 py-3" href={`${href}?format=png&download=1`}>
          Download PNG
        </a>
      </p>
    </section>
  );
}

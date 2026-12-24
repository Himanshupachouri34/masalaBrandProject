/**
 * A PDF response for a batch's lab report. The file name comes from the
 * batch code (letters, digits, hyphens), never from the uploaded name.
 */
export function pdfResponse(pdf: Uint8Array<ArrayBuffer>, batchCode: string, disposition: "inline" | "attachment") {
  return new Response(new Blob([pdf], { type: "application/pdf" }), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="${batchCode}-lab-report.pdf"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}

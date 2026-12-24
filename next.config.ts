import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Admin forms upload NABL lab report PDFs (up to 10 MB, see
    // src/lib/batches/pdf.ts). The default limit for form posts is 1 MB.
    serverActions: { bodySizeLimit: "11mb" },
  },
  // Speed (6.1): serve pictures as AVIF, falling back to WebP.
  images: {
    formats: ["image/avif", "image/webp"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);

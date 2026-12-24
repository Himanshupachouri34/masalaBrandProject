import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    environment: "node",
    // next-intl imports "next/navigation" without an extension, which plain
    // Node can't resolve; let Vite bundle it so component tests can render.
    server: { deps: { inline: ["next-intl"] } },
  },
});

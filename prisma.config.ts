import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Read from .env. Not required for `prisma generate`, which runs on
    // npm install, so a fresh clone installs before .env exists.
    url: process.env.DATABASE_URL ?? "",
  },
});

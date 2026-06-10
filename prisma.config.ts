import { loadEnvFile } from "node:process";

import { defineConfig, env } from "prisma/config";

try {
  loadEnvFile(".env");
} catch {
  // CI or shell environments may provide DATABASE_URL directly.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});

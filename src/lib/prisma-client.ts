import { loadEnvFile } from "node:process";

import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

export function createPrismaClient() {
  try {
    loadEnvFile(".env");
  } catch {
    // CI, Vercel, or the shell may provide DATABASE_URL directly.
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is required to create Prisma Client.");
  }

  const adapter = new PrismaPg({ connectionString });

  return new PrismaClient({ adapter });
}

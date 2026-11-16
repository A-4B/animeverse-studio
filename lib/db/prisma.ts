import { PrismaClient } from "@prisma/client";

/**
 * Next.js dev mode re-evaluates modules on every hot reload, which would open a
 * new connection pool each time. Cache the client on globalThis instead.
 */
const globalForPrisma = globalThis as unknown as { animeversePrisma?: PrismaClient };

export const prisma =
  globalForPrisma.animeversePrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.animeversePrisma = prisma;
}

import { PrismaClient } from "@/lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

function createPrismaClient() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    idleTimeoutMillis: 1,
  });
  return new PrismaClient({ adapter });
}

// In Cloudflare Workers, TCP sockets cannot be shared across requests.
// Creating a fresh client per operation in production avoids cross-request I/O hangs.
export const prisma: PrismaClient =
  process.env.NODE_ENV === "production"
    ? (new Proxy({} as PrismaClient, {
        get(_target, prop) {
          const client = createPrismaClient();
          const value = Reflect.get(client, prop, client);
          return typeof value === "function" ? value.bind(client) : value;
        },
      }) as PrismaClient)
    : globalForPrisma.prisma || (globalForPrisma.prisma = createPrismaClient());

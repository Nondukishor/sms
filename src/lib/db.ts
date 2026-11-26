import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalDatabase = globalThis as typeof globalThis & {
  registryDb?: PrismaClient;
};

export function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required.");
  return (globalDatabase.registryDb ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  }));
}

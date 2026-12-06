import "server-only";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

const globalForPetora = globalThis as typeof globalThis & {
  petoraPool?: Pool;
};

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL harus diatur untuk mengakses PostgreSQL.");
  }

  globalForPetora.petoraPool ??= new Pool({ connectionString });
  return globalForPetora.petoraPool;
}

export function getDb() {
  return drizzle(getPool(), { schema });
}

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { drizzle as drizzleVault } from "drizzle-orm/neon-serverless";
import { createVaultPool, validateDatabaseSession } from "./vault-pool.mjs";

import { requiredEnv } from "@/lib/env";
import * as schema from "@/lib/db/schema";

let database: ReturnType<typeof createDatabase> | undefined;

function createDatabase() {
  if (process.env.PAPERCLEAN_DATABASE_TRANSPORT !== undefined) {
    return drizzleVault(createVaultPool(validateDatabaseSession()), { schema });
  }
  const client = neon(requiredEnv("DATABASE_URL"));
  return drizzle(client, { schema });
}

export function db() {
  database ??= createDatabase();
  return database;
}

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { Agent } from "undici";

import { requiredEnv } from "@/lib/env";
import * as schema from "@/lib/db/schema";

const neonFetchOptions: RequestInit & { dispatcher: Agent } = {
  dispatcher: new Agent({
    connect: { rejectUnauthorized: true, ecdhCurve: "X25519MLKEM768:X25519" },
  }),
};

let database: ReturnType<typeof createDatabase> | undefined;

function createDatabase() {
  const url = requiredEnv("DATABASE_URL");
  const host = URL.canParse(url) ? new URL(url).hostname : null;
  const neonHost = host?.endsWith(".neon.tech");
  const client = neon(url, neonHost ? { fetchOptions: neonFetchOptions } : undefined);
  return drizzle(client, { schema });
}

export function db() {
  database ??= createDatabase();
  return database;
}

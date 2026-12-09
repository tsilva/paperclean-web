import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { featureFlags } from "@/lib/env";

export async function GET() {
  if (process.env.PAPERCLEAN_LOCAL_VAULT !== "1" || process.env.NODE_ENV !== "development" || process.env.VERCEL) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  try {
    await db().execute(sql`select 1`);
    return Response.json({ ok: true, isolated_database: true, conversion_enabled: featureFlags.conversion,
      payments_enabled: featureFlags.stripe, dispatch_enabled: featureFlags.dispatch,
      credential_mode: "public-placeholder" });
  } catch {
    return Response.json({ ok: false, error: "Local database check failed; details withheld" }, { status: 503 });
  }
}

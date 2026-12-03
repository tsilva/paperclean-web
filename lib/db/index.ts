import tls from "node:tls";
import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { Agent } from "undici";

import { requiredEnv } from "@/lib/env";
import * as schema from "@/lib/db/schema";

const neonFetchOptions: RequestInit & { dispatcher: Agent } = {
  dispatcher: new Agent({
    connect: { rejectUnauthorized: true, ecdhCurve: "X25519MLKEM768:X25519" },
  }),
};

function httpsEndpoint(host: string) {
  const endpoint = neonConfig.fetchEndpoint;
  return typeof endpoint === "function" ? endpoint(host, 5432) : endpoint;
}

// Temporary production diagnostic for the existing Neon transport.
let observing = false;
function observeNeonTls(url: string) {
  if (observing || !URL.canParse(url)) return;
  const host = new URL(url).hostname;
  if (!host.endsWith(".neon.tech")) return;
  observing = true;
  const connect = tls.connect;
  let observed = false;
  tls.connect = function observeConnect(this: unknown, ...args: unknown[]) {
    const socket: tls.TLSSocket = Reflect.apply(connect, this, args);
    const servername = (args[0] as tls.ConnectionOptions | undefined)?.servername;
    if (!observed && servername === host) {
      socket.once("secureConnect", () => {
        if (observed || socket.isSessionReused()) return;
        const group = (socket.getEphemeralKeyInfo() as { name?: string })?.name;
        if (!group || !/^[a-zA-Z0-9_-]{1,48}$/.test(group)) return;
        observed = true;
        if (tls.connect === observeConnect) tls.connect = connect;
        const verified = socket.authorized
          && tls.checkServerIdentity(servername, socket.getPeerCertificate()) === undefined;
        console.info(`paperclean_neon_tls group=${group} hostnameVerified=${verified}`);
      });
    }
    return socket;
  };
}

export async function probeNeonTls() {
  const url = process.env.DATABASE_URL;
  const host = url && URL.canParse(url) ? new URL(url).hostname : null;
  const endpoint = host?.endsWith(".neon.tech")
    ? httpsEndpoint(host)
    : "https://api.us-east-1.aws.neon.tech/sql";
  observeNeonTls(endpoint);
  await fetch(endpoint, {
    ...neonFetchOptions,
    method: "HEAD",
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  }).catch(() => undefined);
}

let database: ReturnType<typeof createDatabase> | undefined;

function createDatabase() {
  const url = requiredEnv("DATABASE_URL");
  const host = URL.canParse(url) ? new URL(url).hostname : null;
  const neonHost = host?.endsWith(".neon.tech");
  if (neonHost && host) observeNeonTls(httpsEndpoint(host));
  const client = neon(url, neonHost ? { fetchOptions: neonFetchOptions } : undefined);
  return drizzle(client, { schema });
}

export function db() {
  database ??= createDatabase();
  return database;
}

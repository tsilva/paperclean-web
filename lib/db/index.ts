import tls from "node:tls";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { requiredEnv } from "@/lib/env";
import * as schema from "@/lib/db/schema";

// Temporary production diagnostic for the existing Neon transport.
let observing = false;
function observeNeonTls(url: string) {
  if (observing || !URL.canParse(url)) return;
  const host = new URL(url).hostname;
  if (!host.endsWith(".neon.tech")) return;
  observing = true;
  const direct = host.replace(/-pooler(?=\.)/, "");
  const connect = tls.connect;
  let observed = false;
  tls.connect = function observeConnect(this: unknown, ...args: unknown[]) {
    const socket: tls.TLSSocket = Reflect.apply(connect, this, args);
    const servername = (args[0] as tls.ConnectionOptions | undefined)?.servername;
    if (!observed && (servername === host || servername === direct)) {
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

let database: ReturnType<typeof createDatabase> | undefined;

function createDatabase() {
  const url = requiredEnv("DATABASE_URL");
  observeNeonTls(url);
  const client = neon(url);
  return drizzle(client, { schema });
}

export function db() {
  database ??= createDatabase();
  return database;
}

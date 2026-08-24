import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql/node";
import * as schema from "@/lib/db/schema";

/**
 * Local `file:` SQLite (or a local libSQL replica) via the native driver.
 * Node-only — keep behind `server-only` / getDb.
 */
export function createLocalDb(url: string, authToken?: string) {
  const client = createClient({
    url,
    authToken,
  });
  return drizzle(client, { schema });
}

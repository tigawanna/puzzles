import { defineConfig } from "drizzle-kit";
import { DEFAULT_DATABASE_URL, isTursoRemote } from "./lib/db/turso";

const databaseUrl = process.env.DATABASE_URL?.trim() || DEFAULT_DATABASE_URL;
const remote = isTursoRemote(databaseUrl);

/**
 * Turso Cloud → dialect `turso` + auth token.
 * Local `file:` (or local libSQL) → dialect `sqlite`.
 */
export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: remote ? "turso" : "sqlite",
  dbCredentials: remote
    ? {
        url: databaseUrl,
        authToken: process.env.DATABASE_AUTH_TOKEN ?? "",
      }
    : {
        url: databaseUrl,
      },
});

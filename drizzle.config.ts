import { defineConfig } from "drizzle-kit";

/** drizzle-kit config: schema → SQL migrations under ./drizzle, DB at ./data/puzzles.db. */
export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: "./data/puzzles.db",
  },
});

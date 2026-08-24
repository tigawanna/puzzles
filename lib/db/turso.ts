/** Default local SQLite when DATABASE_URL is unset. */
export const DEFAULT_DATABASE_URL = "file:./data/puzzles.db";

/**
 * Remote Turso Cloud — not a local libSQL replica (`libsql://127.0.0.1`).
 * Matches `@repo/db` in tigawanna.
 */
export function isTursoRemote(url: string) {
  return (
    url.startsWith("libsql://") && !url.includes("127.0.0.1") && !url.includes("localhost")
  );
}

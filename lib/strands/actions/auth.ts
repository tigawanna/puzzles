/** Gate admin mutations: open in dev; require x-admin-secret in production. */
export async function requireAdmin(): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    return;
  }

  const secret = process.env.ADMIN_SECRET;
  if (!secret) {
    throw new Error("ADMIN_SECRET must be set in production");
  }

  const { headers } = await import("next/headers");
  const requestHeaders = await headers();
  if (requestHeaders.get("x-admin-secret") !== secret) {
    throw new Error("Unauthorized");
  }
}

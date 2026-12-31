"use client";
// Connection to Neon (database + sign-in), straight from the browser.
// The two URLs are public by design: security comes from the sign-in token and the
// Row-Level Security rules in db/schema.sql, not from hiding these addresses.
//
// When the URLs aren't set (e.g. running locally without a .env.local), the site
// falls back to "browser-only" mode: demo sign-in, data saved in this browser.
import { createClient } from "@neon/neon-js";

const authUrl = process.env.NEXT_PUBLIC_NEON_AUTH_URL ?? "";
const dataApiUrl = process.env.NEXT_PUBLIC_NEON_DATA_API_URL ?? "";

/** True when this build is connected to a Neon database. */
export const neonEnabled = Boolean(authUrl && dataApiUrl);

function makeClient() {
  return createClient({ auth: { url: authUrl }, dataApi: { url: dataApiUrl } });
}
type NeonClient = ReturnType<typeof makeClient>;

let client: NeonClient | null = null;

/** The shared Neon client. Only call when `neonEnabled` is true. */
export function neon(): NeonClient {
  if (!neonEnabled) throw new Error("Neon is not configured for this build.");
  client ??= makeClient();
  return client;
}

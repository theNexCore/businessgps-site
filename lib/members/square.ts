import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Square integration settings (Vercel environment variables):
 *   SQUARE_ACCESS_TOKEN          production access token from the Square Developer Dashboard
 *   SQUARE_WEBHOOK_SIGNATURE_KEY signature key shown on the webhook subscription
 *   SQUARE_WEBHOOK_URL           the exact URL registered in Square, e.g. https://ourbizgps.com/api/square/webhook
 *   SQUARE_ENVIRONMENT           "production" (default) or "sandbox"
 */
const base = () =>
  process.env.SQUARE_ENVIRONMENT === "sandbox" ? "https://connect.squareupsandbox.com" : "https://connect.squareup.com";

/** Square signs HMAC-SHA256(signature key, notification URL + raw body), base64. */
export function verifySquareSignature(rawBody: string, signature: string | null): boolean {
  const key = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
  const url = process.env.SQUARE_WEBHOOK_URL;
  if (!key || !url || !signature) return false;
  const expected = Buffer.from(createHmac("sha256", key).update(url + rawBody).digest("base64"));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

async function square<T>(path: string): Promise<T | null> {
  const token = process.env.SQUARE_ACCESS_TOKEN;
  if (!token) return null;
  const res = await fetch(`${base()}${path}`, {
    headers: { Authorization: `Bearer ${token}`, "Square-Version": "2025-01-23", "Content-Type": "application/json" },
    cache: "no-store",
  });
  return res.ok ? ((await res.json()) as T) : null;
}

/** The customer's email in Square, used to match them to a member the first time. */
export async function squareCustomerEmail(customerId: string): Promise<string | null> {
  const data = await square<{ customer?: { email_address?: string } }>(`/v2/customers/${encodeURIComponent(customerId)}`);
  return data?.customer?.email_address?.toLowerCase() ?? null;
}

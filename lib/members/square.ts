import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

/**
 * Square integration settings (Vercel environment variables):
 *   SQUARE_ACCESS_TOKEN                 production access token (secret)
 *   NEXT_PUBLIC_SQUARE_APPLICATION_ID   production application ID (not secret; the card form needs it)
 *   SQUARE_WEBHOOK_SIGNATURE_KEY        signature key shown on the webhook subscription (secret)
 *   SQUARE_WEBHOOK_URL                  the exact URL registered in Square
 *   SQUARE_LOCATION_ID                  optional; defaults to the account's first active location
 *   SQUARE_PLAN_VARIATION_ID            optional; defaults to the account's only subscription plan
 *   SQUARE_ENVIRONMENT                  "production" (default) or "sandbox"
 */
export const squareSandbox = () => process.env.SQUARE_ENVIRONMENT === "sandbox";
const base = () => (squareSandbox() ? "https://connect.squareupsandbox.com" : "https://connect.squareup.com");

/** Square signs HMAC-SHA256(signature key, notification URL + raw body), base64. */
export function verifySquareSignature(rawBody: string, signature: string | null): boolean {
  const key = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
  const url = process.env.SQUARE_WEBHOOK_URL;
  if (!key || !url || !signature) return false;
  const expected = Buffer.from(createHmac("sha256", key).update(url + rawBody).digest("base64"));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

type SquareError = { errors?: { detail?: string; code?: string }[] };

async function square<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T & SquareError> {
  const token = process.env.SQUARE_ACCESS_TOKEN;
  if (!token) throw new Error("Square isn’t connected yet (SQUARE_ACCESS_TOKEN is missing).");
  const res = await fetch(`${base()}${path}`, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${token}`, "Square-Version": "2025-01-23", "Content-Type": "application/json" },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  return (await res.json()) as T & SquareError;
}

const firstError = (r: SquareError) => r.errors?.[0]?.detail ?? r.errors?.[0]?.code;

/** The customer's email in Square, used to match them to a member the first time. */
export async function squareCustomerEmail(customerId: string): Promise<string | null> {
  try {
    const data = await square<{ customer?: { email_address?: string } }>(`/v2/customers/${encodeURIComponent(customerId)}`);
    return data.customer?.email_address?.toLowerCase() ?? null;
  } catch {
    return null;
  }
}

export async function squareLocationId(): Promise<string | null> {
  if (process.env.SQUARE_LOCATION_ID) return process.env.SQUARE_LOCATION_ID;
  const data = await square<{ locations?: { id: string; status: string }[] }>("/v2/locations");
  return data.locations?.find((l) => l.status === "ACTIVE")?.id ?? null;
}

export type Plan = { variationId: string; name: string; amountCents: number | null };

/** The membership plan: SQUARE_PLAN_VARIATION_ID if set, otherwise the account's only plan. */
export async function squarePlan(): Promise<Plan | null> {
  const data = await square<{
    objects?: {
      is_deleted?: boolean;
      subscription_plan_data?: {
        name?: string;
        subscription_plan_variations?: {
          id: string;
          is_deleted?: boolean;
          subscription_plan_variation_data?: { name?: string; phases?: { pricing?: { price?: { amount?: number } } }[] };
        }[];
      };
    }[];
  }>("/v2/catalog/search", { method: "POST", body: { object_types: ["SUBSCRIPTION_PLAN"] } });
  const variations = (data.objects ?? [])
    .filter((o) => !o.is_deleted)
    .flatMap((o) =>
      (o.subscription_plan_data?.subscription_plan_variations ?? [])
        .filter((v) => !v.is_deleted)
        .map((v) => ({
          variationId: v.id,
          name: v.subscription_plan_variation_data?.name ?? o.subscription_plan_data?.name ?? "Membership",
          amountCents: v.subscription_plan_variation_data?.phases?.at(-1)?.pricing?.price?.amount ?? null,
        })),
    );
  const wanted = process.env.SQUARE_PLAN_VARIATION_ID;
  if (wanted) return variations.find((v) => v.variationId === wanted) ?? { variationId: wanted, name: "Membership", amountCents: null };
  if (variations.length === 1) return variations[0];
  // Several plans (e.g. an old $0 one): use the only one that actually charges.
  const priced = variations.filter((v) => (v.amountCents ?? 0) > 0);
  return priced.length === 1 ? priced[0] : null;
}

/** Find this member in Square by email, or create them. */
export async function ensureCustomer(m: { id: number; email: string; name: string; phone: string | null; square_customer_id: string | null }) {
  if (m.square_customer_id) return m.square_customer_id;
  const found = await square<{ customers?: { id: string }[] }>("/v2/customers/search", {
    method: "POST",
    body: { query: { filter: { email_address: { exact: m.email } } }, limit: 1 },
  });
  if (found.customers?.[0]) return found.customers[0].id;
  const [given, ...rest] = m.name.split(" ");
  const created = await square<{ customer?: { id: string } }>("/v2/customers", {
    method: "POST",
    body: {
      idempotency_key: randomUUID(),
      given_name: given,
      family_name: rest.join(" ") || undefined,
      email_address: m.email,
      reference_id: `bgps-${m.id}`,
    },
  });
  if (!created.customer) throw new Error(firstError(created) ?? "Square couldn’t create the customer.");
  return created.customer.id;
}

/** Save the card the member just entered (a one-time token from the card form) to their Square profile. */
export async function saveCard(customerId: string, cardToken: string) {
  const r = await square<{ card?: { id: string; card_brand?: string; last_4?: string } }>("/v2/cards", {
    method: "POST",
    body: { idempotency_key: randomUUID(), source_id: cardToken, card: { customer_id: customerId } },
  });
  if (!r.card) throw new Error(firstError(r) ?? "Square couldn’t save the card.");
  return r.card;
}

/** startDate (YYYY-MM-DD) lets someone who already paid this month start billing when that month runs out. */
export async function startSubscription(customerId: string, cardId: string, plan: Plan, locationId: string, startDate?: string) {
  const r = await square<{ subscription?: { id: string; status?: string; charged_through_date?: string } }>("/v2/subscriptions", {
    method: "POST",
    body: {
      idempotency_key: randomUUID(),
      location_id: locationId,
      plan_variation_id: plan.variationId,
      customer_id: customerId,
      card_id: cardId,
      timezone: "America/Chicago",
      start_date: startDate,
    },
  });
  if (!r.subscription) throw new Error(firstError(r) ?? "Square couldn’t start the membership.");
  return r.subscription;
}

/** One-time charge on a saved card (the pre-launch first month). */
export async function chargeCard(customerId: string, cardId: string, amountCents: number, locationId: string, note: string) {
  const r = await square<{ payment?: { id: string; status?: string } }>("/v2/payments", {
    method: "POST",
    body: {
      idempotency_key: randomUUID(),
      source_id: cardId,
      customer_id: customerId,
      location_id: locationId,
      amount_money: { amount: amountCents, currency: "USD" },
      note,
      autocomplete: true,
    },
  });
  if (!r.payment || r.payment.status === "FAILED") throw new Error(firstError(r) ?? "The card was declined.");
  return r.payment;
}

export async function setSubscriptionCard(subscriptionId: string, cardId: string) {
  const r = await square<{ subscription?: { id: string } }>(`/v2/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: "PUT",
    body: { subscription: { card_id: cardId } },
  });
  if (!r.subscription) throw new Error(firstError(r) ?? "Square couldn’t update the card.");
}

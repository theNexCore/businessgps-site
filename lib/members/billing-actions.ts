"use server";

import { revalidatePath } from "next/cache";
import { sql } from "./db";
import { requireMember } from "./dal";
import { ensureCustomer, saveCard, setSubscriptionCard, squareLocationId, squarePlan, startSubscription } from "./square";

export type BillingResult = { ok?: string; error?: string; crm?: Record<string, string> };

type BillingRow = { square_customer_id: string | null; square_subscription_id: string | null; payment_status: string; paid_through: string | null };

/**
 * The card form on the Profile page sends a one-time token from Square (never the card number).
 * First time: save the card and start the monthly membership. After that: swap the card on file.
 */
export async function submitCard(cardToken: string): Promise<BillingResult> {
  const me = await requireMember();
  if (!cardToken) return { error: "The card didn’t go through. Check the details and try again." };
  const rows = await sql<BillingRow>`SELECT square_customer_id, square_subscription_id, payment_status, paid_through::text FROM members WHERE id = ${me.id}`;
  const row = rows[0];
  try {
    const customerId = await ensureCustomer({ ...me, square_customer_id: row?.square_customer_id ?? null });
    const card = await saveCard(customerId, cardToken);
    await sql`UPDATE members SET square_customer_id = ${customerId}, card_brand = ${card.card_brand ?? null}, card_last4 = ${card.last_4 ?? null} WHERE id = ${me.id}`;

    if (row?.square_subscription_id && row.payment_status !== "cancelled") {
      await setSubscriptionCard(row.square_subscription_id, card.id);
      revalidatePath("/members/profile");
      return { ok: "Card updated. Your next payment will use it." };
    }

    const [plan, locationId] = await Promise.all([squarePlan(), squareLocationId()]);
    if (!plan || !locationId) return { error: "Membership billing isn’t set up in Square yet. Talk to your Chapter Lead." };
    // Already paid for part of this month? Start billing the day that runs out, not today.
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
    const startDate = row?.paid_through && row.paid_through > today ? row.paid_through : undefined;
    const sub = await startSubscription(customerId, card.id, plan, locationId, startDate);
    await sql`
      UPDATE members SET square_subscription_id = ${sub.id},
        paid_through = COALESCE(${sub.charged_through_date ?? null}::date, paid_through),
        payment_status = CASE WHEN payment_status = 'comped' THEN payment_status ELSE 'current' END
      WHERE id = ${me.id}`;
    revalidatePath("/members", "layout");
    return {
      crm: {
        source: "membership-started",
        _subject: `New paid BusinessGPS membership: ${me.name}`,
        name: me.name,
        email: me.email,
        mobile: me.phone ?? "",
        business: me.business ?? "",
        billing_starts: startDate ?? "today",
      },
      ok: startDate
        ? `You’re set. Your card will be charged monthly starting ${startDate}, when your current month runs out.`
        : "You’re in. Your membership is active and renews monthly on this card.",
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong with Square. Try again." };
  }
}

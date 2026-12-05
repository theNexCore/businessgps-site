import { sql } from "@/lib/members/db";
import { squareCustomerEmail, verifySquareSignature } from "@/lib/members/square";

/**
 * Square → BusinessGPS. Subscribe this URL in the Square Developer Dashboard to:
 *   invoice.payment_made, invoice.scheduled_charge_failed, subscription.created, subscription.updated
 * Each event finds the member by Square customer ID (or, the first time, by email)
 * and updates their payment status.
 */
type Event = {
  type?: string;
  data?: {
    object?: {
      invoice?: {
        id?: string;
        primary_recipient?: { customer_id?: string };
        subscription_id?: string;
        payment_requests?: { computed_amount_money?: { amount?: number } }[];
      };
      subscription?: { id?: string; customer_id?: string; status?: string; charged_through_date?: string };
    };
  };
};

async function findMember(customerId: string): Promise<number | null> {
  const byId = await sql<{ id: number }>`SELECT id FROM members WHERE square_customer_id = ${customerId}`;
  if (byId[0]) return byId[0].id;
  const email = await squareCustomerEmail(customerId);
  if (!email) return null;
  const byEmail = await sql<{ id: number }>`
    UPDATE members SET square_customer_id = ${customerId} WHERE lower(email) = ${email} AND square_customer_id IS NULL RETURNING id`;
  return byEmail[0]?.id ?? null;
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifySquareSignature(raw, req.headers.get("x-square-hmacsha256-signature"))) {
    return new Response("Bad signature", { status: 401 });
  }
  const event = JSON.parse(raw) as Event;
  const obj = event.data?.object;

  if (event.type === "invoice.payment_made" || event.type === "invoice.scheduled_charge_failed") {
    const customerId = obj?.invoice?.primary_recipient?.customer_id;
    const memberId = customerId ? await findMember(customerId) : null;
    if (memberId) {
      if (event.type === "invoice.payment_made") {
        const cents = obj?.invoice?.payment_requests?.[0]?.computed_amount_money?.amount ?? null;
        if (cents) {
          await sql`
            INSERT INTO payments (member_id, amount_cents, method, square_invoice_id)
            VALUES (${memberId}, ${cents}, 'square', ${obj?.invoice?.id ?? null})
            ON CONFLICT (square_invoice_id) DO NOTHING`;
        }
        await sql`
          UPDATE members SET payment_status = 'current', last_payment_at = now(), last_payment_cents = ${cents},
            square_subscription_id = COALESCE(${obj?.invoice?.subscription_id ?? null}, square_subscription_id)
          WHERE id = ${memberId} AND payment_status <> 'comped'`;
      } else {
        await sql`UPDATE members SET payment_status = 'past due' WHERE id = ${memberId} AND payment_status <> 'comped'`;
      }
    }
  }

  if (event.type === "subscription.created" || event.type === "subscription.updated") {
    const sub = obj?.subscription;
    const memberId = sub?.customer_id ? await findMember(sub.customer_id) : null;
    if (memberId && sub) {
      const status = sub.status === "CANCELED" || sub.status === "DEACTIVATED" ? "cancelled" : null;
      await sql`
        UPDATE members SET
          square_subscription_id = ${sub.id ?? null},
          paid_through = COALESCE(${sub.charged_through_date ?? null}::date, paid_through),
          payment_status = CASE WHEN payment_status = 'comped' THEN payment_status
                                WHEN ${status}::text IS NOT NULL THEN ${status}::text
                                WHEN payment_status = 'not set up' THEN 'current' ELSE payment_status END
        WHERE id = ${memberId}`;
    }
  }

  return new Response("ok");
}

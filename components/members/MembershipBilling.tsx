import { sql, PAYMENT_LABELS, type Member } from "@/lib/members/db";
import { squareLocationId, squarePlan, squareSandbox, type Plan } from "@/lib/members/square";
import { CardForm } from "./CardForm";
import { Card, fmtDate } from "./fields";

/** Membership status plus the embedded Square card form: start a membership, or update the card on file. */
export async function MembershipBilling({ me }: { me: Member }) {
  const rows = await sql<{ square_subscription_id: string | null; card_brand: string | null; card_last4: string | null }>`
    SELECT square_subscription_id, card_brand, card_last4 FROM members WHERE id = ${me.id}`;
  const billing = rows[0];
  const appId = process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID;
  let plan: Plan | null = null;
  let locationId: string | null = null;
  try {
    [plan, locationId] = await Promise.all([squarePlan(), squareLocationId()]);
  } catch {
    // Square not connected yet; the card form stays hidden.
  }
  const hasSub = !!billing?.square_subscription_id && me.payment_status !== "cancelled";
  const canPay = !!appId && !!locationId && (hasSub || !!plan);
  const color = me.payment_status === "past due" ? "text-redink" : me.payment_status === "current" ? "text-tealink" : "text-navy";

  return (
    <Card eyebrow="Membership" title={hasSub ? "Your membership" : "Start your membership"}>
      <p className={`text-lg font-bold ${color}`}>{PAYMENT_LABELS[me.payment_status]}</p>
      {me.paid_through && <p className="text-sm text-navy/70">Paid through {fmtDate(me.paid_through, { month: "long", day: "numeric", year: "numeric" })}</p>}
      {billing?.card_last4 && <p className="text-sm text-navy/70">Card on file: {billing.card_brand?.replace(/_/g, " ").toLowerCase()} ending {billing.card_last4}</p>}
      {!hasSub && plan?.amountCents != null && (
        <p className="mt-2 font-bold text-navy">
          {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(plan.amountCents / 100)} a month · renews automatically
        </p>
      )}

      {me.payment_status === "comped" ? (
        <p className="mt-3 text-sm text-navy/70">Your membership is covered. Nothing to pay.</p>
      ) : canPay ? (
        <div className="mt-4">
          {hasSub && <p className="mb-2 text-sm font-semibold text-navy">Update your card</p>}
          <CardForm appId={appId!} locationId={locationId!} sandbox={squareSandbox()} label={hasSub ? "Save new card" : "Start membership"} />
        </div>
      ) : (
        <p className="mt-3 text-sm text-navy/70">Online payment is being set up. Talk to your Chapter Lead in the meantime.</p>
      )}
    </Card>
  );
}

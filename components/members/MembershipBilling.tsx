import { sql, PAYMENT_LABELS, type Member } from "@/lib/members/db";
import { squareLocationId, squarePlan, squareSandbox, type Plan } from "@/lib/members/square";
import { chapterLaunched } from "@/lib/members/queries";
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
  const home = (await sql<{ chapter_id: string }>`SELECT chapter_id FROM members WHERE id = ${me.id}`)[0]?.chapter_id ?? me.chapter_id;
  const launched = await chapterLaunched(home);
  const hasSub = (!!billing?.square_subscription_id && me.payment_status !== "cancelled") || me.payment_status === "waiting";
  const canPay = !!appId && !!locationId && (hasSub || !!plan);
  const color = me.payment_status === "past due" ? "text-redink" : me.payment_status === "current" ? "text-tealink" : "text-navy";

  return (
    <Card eyebrow="Membership" title={hasSub ? "Your membership" : "Start your membership"}>
      <p className={`text-lg font-bold ${color}`}>{PAYMENT_LABELS[me.payment_status]}</p>
      {me.paid_through && (() => {
        const [y, mo, d] = me.paid_through.split("-").map(Number);
        const next = new Date(Date.UTC(y, mo, d)); // one month after paid_through
        const nextStr = next.toISOString().slice(0, 10);
        return <p className="text-sm text-navy/70">Next billing date: {fmtDate(nextStr, { month: "long", day: "numeric", year: "numeric" })}</p>;
      })()}
      {billing?.card_last4 && <p className="text-sm text-navy/70">Card on file: {billing.card_brand?.replace(/_/g, " ").toLowerCase()} ending {billing.card_last4}</p>}
      {!launched && (
        <p className="mt-2 rounded-xl bg-wash px-4 py-2.5 text-sm text-navy">
          Your chapter is in <b>pre-launch</b>. Your first month is paid today and covers the month the chapter launches. Monthly billing starts the month after launch.
        </p>
      )}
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
          <CardForm appId={appId!} locationId={locationId!} sandbox={squareSandbox()} label={hasSub ? "Save new card" : launched ? "Start membership" : "Pay first month"} />
        </div>
      ) : (
        <p className="mt-3 text-sm text-navy/70">Online payment is being set up. Talk to your Chapter Lead in the meantime.</p>
      )}
    </Card>
  );
}

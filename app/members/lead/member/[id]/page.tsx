import Link from "next/link";
import { notFound } from "next/navigation";
import { requireLeader } from "@/lib/members/dal";
import { sqlRaw, MEMBER_COLUMNS, type Member } from "@/lib/members/db";
import { attendanceHistory, membershipsFor, paymentsFor, referralStats } from "@/lib/members/queries";
import { deletePayment, recordPayment } from "@/lib/members/leader-actions";
import { chapters } from "@/data/chapters";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { Card, Field, Select, fmtDate, money } from "@/components/members/fields";

export const metadata = { title: "Member" };

export default async function MemberDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ chapter?: string }> }) {
  const me = await requireLeader();
  const admin = me.role === "admin";
  const id = Number((await params).id);
  const memberships = await membershipsFor([id]);
  // Leaders can open members of the chapter they're viewing; admins can open anyone.
  if (!memberships.length || (!admin && !memberships.some((x) => x.chapter_id === me.chapter_id))) notFound();
  const requested = (await searchParams).chapter;
  const chapter = memberships.find((x) => x.chapter_id === requested)?.chapter_id
    ?? memberships.find((x) => x.chapter_id === me.chapter_id)?.chapter_id ?? memberships[0].chapter_id;

  const rows = await sqlRaw<Member & { last_payment_at: Date | null }>(
    `SELECT ${MEMBER_COLUMNS}, m.last_payment_at, '[]'::json AS chapters FROM members m
     JOIN member_chapters mc ON mc.member_id = m.id AND mc.chapter_id = $2 WHERE m.id = $1`,
    [id, chapter],
  );
  const p = rows[0];
  if (!p) notFound();
  const [history, pays, stats] = await Promise.all([attendanceHistory(id, chapter), admin ? paymentsFor(id) : Promise.resolve([]), referralStats(id)]);
  const taken = history.filter((h) => h.taken);
  const attended = taken.filter((h) => h.present).length;
  const pct = taken.length ? Math.round((attended / taken.length) * 100) : null;
  const total = pays.reduce((s, x) => s + x.amount_cents, 0);
  const chapterName = (c: string) => chapters.find((x) => x.id === c)?.name ?? c;
  const statusColor = p.payment_status === "past due" ? "text-redink" : p.payment_status === "current" ? "text-tealink" : "text-navy";

  return (
    <div className="space-y-6">
      <Link href="/members/lead" className="text-sm font-bold text-blue hover:underline">← Back to Leadership</Link>

      <Card eyebrow={chapterName(chapter)} title={p.name}>
        <p className="text-navy/70">{[p.business, p.email, p.phone].filter(Boolean).join(" · ")}</p>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-wash p-4"><dt className="text-xs font-bold uppercase tracking-wider text-navy/55">Membership</dt>
            <dd className="mt-1 text-lg font-bold capitalize">{p.status}</dd>
            <dd className="text-xs text-navy/60">Joined {fmtDate(p.joined_on, { month: "short", day: "numeric", year: "numeric" })}</dd></div>
          <div className="rounded-2xl bg-wash p-4"><dt className="text-xs font-bold uppercase tracking-wider text-navy/55">Attendance</dt>
            <dd className="mt-1 text-lg font-bold">{pct === null ? "—" : `${pct}%`}</dd>
            <dd className="text-xs text-navy/60">{attended} of {taken.length} meetings</dd></div>
          {admin && <div className="rounded-2xl bg-wash p-4"><dt className="text-xs font-bold uppercase tracking-wider text-navy/55">Dues</dt>
            <dd className={`mt-1 text-lg font-bold capitalize ${statusColor}`}>{p.payment_status}</dd>
            <dd className="text-xs text-navy/60">{money(total)} paid{p.paid_through ? ` · through ${fmtDate(p.paid_through)}` : ""}</dd></div>}
          <div className="rounded-2xl bg-wash p-4"><dt className="text-xs font-bold uppercase tracking-wider text-navy/55">Referrals</dt>
            <dd className="mt-1 text-lg font-bold">{stats.given} given · {stats.received} received</dd>
            <dd className="text-xs text-navy/60">{money(stats.won_cents)} closed from referrals</dd></div>
        </dl>
        {memberships.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {memberships.map((x) => (
              <Link key={x.chapter_id} href={`?chapter=${x.chapter_id}`}
                className={`rounded-full px-3 py-1 text-xs font-bold ${x.chapter_id === chapter ? "bg-navy text-white" : "bg-wash text-navy"}`}>
                {chapterName(x.chapter_id)}{x.seat ? ` · ${x.seat}` : ""}
              </Link>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card eyebrow={chapterName(chapter)} title="Attendance">
          {history.length ? (
            <ul className="divide-y divide-faint">
              {history.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span><span className="font-bold">{fmtDate(h.meets_on)}</span> <span className="text-sm text-navy/60">· {h.title}</span></span>
                  <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                    !h.taken ? "bg-wash text-navy/50" : h.present ? "bg-tealink text-white" : "bg-redink text-white"}`}>
                    {!h.taken ? "Not taken" : h.present ? "Here" : "Absent"}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="text-navy/60">No meetings since they joined.</p>}
        </Card>

        {admin && (
          <Card eyebrow={`${money(total)} total`} title="Payments">
            <ActionForm action={recordPayment} className="grid gap-3 sm:grid-cols-2" resetOnSuccess>
              <input type="hidden" name="id" value={p.id} />
              <Field label="Amount" name="amount" placeholder="$75" required />
              <Field label="Date" name="paid_on" type="date" />
              <Select label="Method" name="method" defaultValue="cash">
                <option value="cash">Cash</option><option value="check">Check</option><option value="zelle">Zelle</option>
                <option value="square">Square (manual)</option><option value="other">Other</option>
              </Select>
              <Field label="Note" hint="(optional)" name="note" />
              <div className="sm:col-span-2"><Submit variant="navy">Record payment</Submit></div>
            </ActionForm>
            <ul className="mt-5 divide-y divide-faint border-t border-faint">
              {pays.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span><span className="font-bold">{money(x.amount_cents)}</span> · {fmtDate(x.paid_on, { month: "short", day: "numeric", year: "numeric" })} · <span className="capitalize">{x.method}</span>{x.note ? ` · ${x.note}` : ""}</span>
                  {!x.square_invoice_id && (
                    <form action={deletePayment}><input type="hidden" name="id" value={x.id} /><button className="text-xs font-bold text-redink hover:underline">Remove</button></form>
                  )}
                </li>
              ))}
              {!pays.length && <li className="py-2.5 text-sm text-navy/60">No payments recorded yet.</li>}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireLeader } from "@/lib/members/dal";
import { sqlRaw, MEMBER_COLUMNS, PAYMENT_LABELS, type Member } from "@/lib/members/db";
import { attendanceHistory, memberDocs, memberSignatures, membershipsFor, paymentsFor, referralStats } from "@/lib/members/queries";
import { SignedDocUpload } from "@/components/members/SignedDocUpload";
import { chapters } from "@/data/chapters";
import { Card, fmtDate, money } from "@/components/members/fields";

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

  const docs = admin ? await memberDocs([id]) : [];
  const sigs = admin ? await memberSignatures([id]) : [];
  const sigLine = (kind: string) => { const g = sigs.find((x) => x.kind === kind); return g ? `E-signed by “${g.typed_name}” on ${fmtDate(g.signed_at.slice(0, 10), { month: "short", day: "numeric", year: "numeric" })}${g.doc_version ? ` (${g.doc_version})` : ""}` : null; };
  const docOn = (kind: string) => { const d = docs.find((x) => x.kind === kind); return d ? fmtDate(d.uploaded_at.slice(0, 10), { month: "short", day: "numeric", year: "numeric" }) : null; };
  const isLeadership = memberships.some((x) => x.seat) || p.role !== "member";

  return (
    <div className="space-y-6">
      <Link href="/members/lead" className="text-sm font-bold text-blue hover:underline">← Back to Leadership</Link>

      <Card eyebrow={chapterName(chapter)} title={p.name}>
        <p className="text-navy/70">{[p.business, p.email, p.phone].filter(Boolean).join(" · ")}</p>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-wash p-4"><dt className="text-xs font-bold uppercase tracking-wider text-navy/55">Account</dt>
            <dd className="mt-1 text-lg font-bold capitalize">{p.status}</dd>
            <dd className="text-xs text-navy/60">Joined {fmtDate(p.joined_on, { month: "short", day: "numeric", year: "numeric" })}</dd></div>
          <div className="rounded-2xl bg-wash p-4"><dt className="text-xs font-bold uppercase tracking-wider text-navy/55">Attendance</dt>
            <dd className="mt-1 text-lg font-bold">{pct === null ? "—" : `${pct}%`}</dd>
            <dd className="text-xs text-navy/60">{attended} of {taken.length} meetings</dd></div>
          {admin && <div className="rounded-2xl bg-wash p-4"><dt className="text-xs font-bold uppercase tracking-wider text-navy/55">Membership</dt>
            <dd className={`mt-1 text-lg font-bold ${statusColor}`}>{PAYMENT_LABELS[p.payment_status]}</dd>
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

      {admin && (
        <Card eyebrow="Signed agreements" title="Expectation sheets">
          <p className="text-sm text-navy/60">On your phone, tap the button to take a picture of the signed sheet.</p>
          {sigLine("member-expectations") && <p className="mt-2 text-sm font-bold text-tealink">Member expectations: {sigLine("member-expectations")}</p>}
          {sigLine("leadership-expectations") && <p className="mt-1 text-sm font-bold text-tealink">Leadership expectations: {sigLine("leadership-expectations")}</p>}
          <ul className="mt-2 divide-y divide-faint">
            <SignedDocUpload memberId={id} kind="member-expectations" label="Member expectations (signed)" onFile={docOn("member-expectations")} />
            {isLeadership && <SignedDocUpload memberId={id} kind="leadership-expectations" label="Leadership expectations (signed)" onFile={docOn("leadership-expectations")} />}
          </ul>
        </Card>
      )}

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
            <p className="mb-3 text-sm text-navy/65">Membership is paid through Square only. Payments appear here automatically.</p>
            <ul className="divide-y divide-faint border-t border-faint">
              {pays.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span><span className="font-bold">{money(x.amount_cents)}</span> · {fmtDate(x.paid_on, { month: "short", day: "numeric", year: "numeric" })}</span>
                </li>
              ))}
              {!pays.length && <li className="py-2.5 text-sm text-navy/60">No Square payments yet.</li>}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}

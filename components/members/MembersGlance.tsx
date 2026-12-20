import Link from "next/link";
import type { GlanceRow } from "@/lib/members/queries";
import { Card, fmtDate, money } from "./fields";

export function MembersGlance({ rows, chapterName }: { rows: GlanceRow[]; chapterName: (id: string) => string }) {
  const lapsed = rows.filter((r) => r.lapsed).length;
  return (
    <Card eyebrow="Members at a glance" title={`${rows.length} active · ${lapsed} need${lapsed === 1 ? "s" : ""} attention`}>
      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="text-xs font-bold uppercase tracking-wider text-navy/55">
              <th className="px-2 py-2">Member</th>
              <th className="px-2 py-2">Chapter</th>
              <th className="px-2 py-2">Membership</th>
              <th className="px-2 py-2">Last paid</th>
              <th className="px-2 py-2">Paid through</th>
              <th className="px-2 py-2">Monthly autopay</th>
              <th className="px-2 py-2">Signed sheets</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-faint">
            {rows.map((r) => (
              <tr key={r.id} className={r.lapsed ? "bg-red/5" : ""}>
                <td className="px-2 py-2 font-bold"><Link href={`/members/lead/member/${r.id}`} className="hover:underline">{r.name}</Link></td>
                <td className="px-2 py-2 text-navy/70">{chapterName(r.chapter_id)}</td>
                <td className={`px-2 py-2 font-bold ${r.lapsed ? "text-redink" : r.payment_status === "current" ? "text-tealink" : "text-navy/70"}`}>
                  {r.payment_status === "not set up" ? "Not set up" : r.lapsed ? "Past due" : r.payment_status === "comped" ? "Comped" : r.payment_status === "current" ? "Current" : r.payment_status}
                </td>
                <td className="px-2 py-2">{r.last_paid ? `${money(r.last_amount ?? 0)} · ${fmtDate(r.last_paid)}` : "—"}</td>
                <td className={`px-2 py-2 ${r.lapsed ? "font-bold text-redink" : ""}`}>{r.paid_through ? fmtDate(r.paid_through) : "—"}</td>
                <td className="px-2 py-2">{r.recurring ? "Yes" : <span className="font-bold text-redink">No</span>}</td>
                <td className="px-2 py-2 leading-tight">
                  <span className="block">Member <span className={`font-bold ${r.member_signed ? "text-tealink" : "text-redink"}`}>{r.member_signed ? "✓" : "✗"}</span></span>
                  {r.leadership && <span className="block">Leader <span className={`font-bold ${r.leader_signed ? "text-tealink" : "text-redink"}`}>{r.leader_signed ? "✓" : "✗"}</span></span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

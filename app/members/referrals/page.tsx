import { requireMember } from "@/lib/members/dal";
import { chapterMembers, referralsFor, wins } from "@/lib/members/queries";
import { addWin, logReferral, updateReferral } from "@/lib/members/actions";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { Card, Field, Select, TextArea, fmtDate, inputClass, money } from "@/components/members/fields";

export const metadata = { title: "Referrals & Wins" };

const STATUSES = ["new", "contacted", "won", "not a fit"] as const;

export default async function ReferralsPage() {
  const me = await requireMember();
  const [people, refs, chapterWins] = await Promise.all([chapterMembers(me.chapter_id), referralsFor(me.id), wins(me.chapter_id, 30)]);
  const others = people.filter((p) => p.id !== me.id);
  const received = refs.filter((r) => r.to_member === me.id);
  const given = refs.filter((r) => r.from_member === me.id);

  const memberOptions = others.map((p) => (
    <option key={p.id} value={p.id}>{p.name}{p.business ? ` · ${p.business}` : ""}</option>
  ));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card eyebrow="Give" title="I have a referral for…">
        <ActionForm action={logReferral} className="space-y-4" resetOnSuccess>
          <input type="hidden" name="direction" value="give" />
          <Select label="Member" name="member" required defaultValue="">
            <option value="" disabled>Pick a BusinessGPS member</option>
            {memberOptions}
          </Select>
          <Field label="Who’s the referral?" name="contact_name" placeholder="Name" required />
          <Field label="How to reach them" hint="(phone or email)" name="contact_info" />
          <TextArea label="What do they need?" name="notes" />
          <Submit>Send referral</Submit>
        </ActionForm>
      </Card>

      <Card eyebrow="Got one" title="I received a referral from…">
        <ActionForm action={logReferral} className="space-y-4" resetOnSuccess>
          <input type="hidden" name="direction" value="got" />
          <Select label="Member" name="member" required defaultValue="">
            <option value="" disabled>Pick a BusinessGPS member</option>
            {memberOptions}
          </Select>
          <Field label="Who was the referral?" name="contact_name" required />
          <Field label="How to reach them" hint="(optional)" name="contact_info" />
          <TextArea label="Notes" hint="(optional)" name="notes" />
          <Submit variant="navy">Log it</Submit>
        </ActionForm>
      </Card>

      <Card eyebrow={`${received.length}`} title="Referrals you received" className="lg:col-span-2">
        {received.length ? (
          <ul className="divide-y divide-faint">
            {received.map((r) => (
              <li key={r.id} className="grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="font-bold">{r.contact_name} <span className="font-normal text-navy/60">from {r.from_name} · {fmtDate(r.created_at)}</span></p>
                  {r.contact_info && <p className="text-sm text-blue">{r.contact_info}</p>}
                  {r.notes && <p className="text-sm text-navy/75">{r.notes}</p>}
                </div>
                <form action={updateReferral} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <select name="status" defaultValue={r.status} aria-label="Status" className={`${inputClass} mt-0 w-36 py-2`}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                  </select>
                  <input name="value" aria-label="Closed value in dollars" placeholder={r.value_cents ? money(r.value_cents) : "$ value"} className={`${inputClass} mt-0 w-28 py-2`} />
                  <button className="rounded-full bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-blue">Update</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-navy/60">None yet. Tell the room what a great referral looks like for you on your profile.</p>
        )}
      </Card>

      <Card eyebrow={`${given.length}`} title="Referrals you gave" className="lg:col-span-2">
        {given.length ? (
          <ul className="divide-y divide-faint">
            {given.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-3">
                <p><span className="font-bold">{r.contact_name}</span> <span className="text-navy/60">to {r.to_name} · {fmtDate(r.created_at)}</span></p>
                <p className="text-sm font-bold capitalize text-blue">{r.status}{r.status === "won" && r.value_cents ? ` · ${money(r.value_cents)}` : ""}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-navy/60">You haven’t sent one yet.</p>
        )}
      </Card>

      <div id="wins" className="lg:col-span-2">
        <Card eyebrow="Wins" title="Share a win">
          <ActionForm action={addWin} className="flex flex-col gap-3 sm:flex-row sm:items-end" resetOnSuccess>
            <div className="flex-1"><Field label="What happened?" name="body" placeholder="Closed a deal, hit a goal, made a hire…" required /></div>
            <Submit>Post win</Submit>
          </ActionForm>
          <ul className="mt-6 space-y-3">
            {chapterWins.map((w) => (
              <li key={w.id} className="rounded-2xl bg-wash px-5 py-3">
                <span className="font-bold">{w.name}</span> <span className="text-sm text-navy/50">{fmtDate(w.created_at)}</span>
                <p className="text-navy/85">{w.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

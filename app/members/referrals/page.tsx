import { requireMember } from "@/lib/members/dal";
import { allMembers, chapterMembers, openNeeds, referralsFor, wins } from "@/lib/members/queries";
import Link from "next/link";
import { chapters } from "@/data/chapters";
import { IndustryDirectory, MemberPicker, type DirectoryMember } from "@/components/members/MemberPicker";
import { addWin, closeNeed, logReferral, postNeed, updateReferral } from "@/lib/members/actions";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { Card, Field, TextArea, fmtDate, inputClass, money } from "@/components/members/fields";

export const metadata = { title: "Referrals & Wins" };

const STATUSES = ["new", "contacted", "won", "not a fit"] as const;

export default async function ReferralsPage({ searchParams }: { searchParams: Promise<{ to?: string; tab?: string }> }) {
  const me = await requireMember();
  const { to, tab: requested } = await searchParams;
  const tab = requested === "got" || requested === "need" ? requested : "give";
  const [people, refs, chapterWins, needs, mine] = await Promise.all([allMembers(), referralsFor(me.id), wins(me.chapter_id, 30), openNeeds(), chapterMembers(me.chapter_id)]);
  const chapterIds = mine.map((p) => p.id);
  const chapterName = (id: string) => (chapters.find((c) => c.id === id)?.name ?? "").replace(/^NexCore /, "");
  // Referrals go to any BusinessGPS member, in any chapter.
  const others: DirectoryMember[] = people.filter((p) => p.id !== me.id).map((p) => ({
    id: p.id, name: p.name, business: p.business, industry: p.industry, chapter: chapterName(p.chapter_id), email: p.email, phone: p.phone, photo_url: p.photo_url,
  }));
  const received = refs.filter((r) => r.to_member === me.id);
  const given = refs.filter((r) => r.from_member === me.id);
  const freshCount = received.filter((r) => r.status === "new").length;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {freshCount > 0 && tab !== "got" && (
        <Link href="/members/referrals?tab=got" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] bg-tealink px-6 py-4 text-white lg:col-span-2">
          <span className="font-bold">You have {freshCount} new referral{freshCount > 1 ? "s" : ""} waiting</span>
          <span className="font-bold">See {freshCount > 1 ? "them" : "it"} →</span>
        </Link>
      )}
      <nav className="flex flex-wrap gap-2 lg:col-span-2" aria-label="Referrals">
        {([["give", "Give a referral"], ["got", "Got a referral"], ["need", "Need a referral"]] as const).map(([k, l]) => (
          <Link key={k} href={`/members/referrals?tab=${k}`}
            className={`rounded-full px-5 py-2.5 text-sm font-bold ${tab === k ? "bg-navy text-white" : "border-2 border-faint text-navy hover:border-navy"}`}>
            {l}{k === "need" && needs.length ? ` (${needs.length})` : ""}{k === "got" && freshCount ? ` (${freshCount} new)` : ""}
          </Link>
        ))}
      </nav>

      {tab === "give" && (<>
      <Card eyebrow="Give a referral" title="I have someone, or someone I know, who needs…" className="lg:col-span-2">
        <IndustryDirectory members={others} myChapter={chapterIds} />
      </Card>

      <div id="send" className="lg:col-span-2 -mb-6" />
      <Card eyebrow="Give" title="I have a referral for…">
        <ActionForm action={logReferral} className="space-y-4" resetOnSuccess>
          <input type="hidden" name="direction" value="give" />
          <MemberPicker members={others} initial={Number(to) || undefined} />
          <Field label="Who’s the referral?" name="contact_name" placeholder="Name" required />
          <Field label="How to reach them" hint="(phone or email)" name="contact_info" />
          <TextArea label="What do they need?" name="notes" required />
          <Submit>Send referral</Submit>
        </ActionForm>
      </Card>

      <Card eyebrow={`${given.length}`} title="Referrals you gave" className="lg:col-span-2">
        {given.length ? (
          <ul className="divide-y divide-faint">
            {given.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-3">
                <div>
                  <p><span className="font-bold">{r.contact_name}</span> <span className="text-navy/60">to {r.to_name} · {fmtDate(r.created_at)}</span></p>
                  {r.notes && <p className="text-sm text-navy/75">{r.notes}</p>}
                </div>
                <p className="text-sm font-bold capitalize text-blue">{r.status}{r.value_cents ? ` · ${money(r.value_cents)}` : ""}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-navy/60">You haven’t sent one yet.</p>
        )}
      </Card>

      </>)}

      {tab === "got" && (<>
      <Card eyebrow="Got one" title="I received a referral from…">
        <ActionForm action={logReferral} className="space-y-4" resetOnSuccess>
          <input type="hidden" name="direction" value="got" />
          <MemberPicker members={others} />
          <Field label="Who was the referral?" name="contact_name" required />
          <Field label="How to reach them" hint="(optional)" name="contact_info" />
          <TextArea label="What was the referral for?" name="notes" placeholder="New roof estimate, payroll setup…" />
          <Field label="Dollar amount" hint="(if you know it)" name="value" inputMode="decimal" placeholder="$2,500" />
          <Submit variant="navy">Log it</Submit>
        </ActionForm>
      </Card>

      <Card eyebrow={`${received.length}`} title="Referrals you received" className="lg:col-span-2">
        {received.length ? (
          <ul className="divide-y divide-faint">
            {received.map((r) => (
              <li key={r.id} className="grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="font-bold">{r.contact_name} <span className="font-normal text-navy/60">from {r.from_name} · {fmtDate(r.created_at)}{r.value_cents ? ` · ${money(r.value_cents)}` : ""}</span></p>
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

      </>)}

      {tab === "need" && (<>
      <Card eyebrow="Need a referral" title="Ask the network">
        <ActionForm action={postNeed} className="space-y-4" resetOnSuccess>
          <Field label="What do you need?" name="need" required placeholder="A commercial roofer · An intro to a school principal" />
          <TextArea label="Details" hint="(optional)" name="details" />
          <Submit>Post it</Submit>
        </ActionForm>
        <p className="mt-3 text-xs text-navy/55">Every BusinessGPS member sees this, in every chapter. Posts drop off after 90 days.</p>
      </Card>

      <Card eyebrow={`${needs.length} open`} title="Members who need a referral">
        {needs.length ? (
          <ul className="divide-y divide-faint">
            {needs.map((n) => (
              <li key={n.id} className="py-3">
                <p className="font-bold">{n.need}</p>
                {n.details && <p className="text-sm text-navy/75">{n.details}</p>}
                <p className="mt-1 text-sm text-navy/60">
                  {n.name}{n.business ? ` · ${n.business}` : ""} · {fmtDate(n.created_at)}
                </p>
                {n.member_id === me.id ? (
                  <form action={closeNeed} className="mt-2"><input type="hidden" name="id" value={n.id} />
                    <button className="text-xs font-bold text-tealink hover:underline">Got it, close this</button></form>
                ) : (
                  <p className="mt-2 flex flex-wrap gap-3 text-sm font-bold">
                    <a href={`mailto:${n.email}?subject=${encodeURIComponent(`Re: ${n.need}`)}`} className="text-blue hover:underline">Email {n.name.split(" ")[0]}</a>
                    {n.phone && <a href={`tel:${n.phone}`} className="text-blue hover:underline">Call</a>}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="text-navy/60">Nobody’s asking right now.</p>}
      </Card>

      </>)}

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

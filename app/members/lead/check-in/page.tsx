import Link from "next/link";
import { requireLeader } from "@/lib/members/dal";
import { attendanceFor, chapterMembers, guestsAt, guestsFor, recentMeetings, todayCentral } from "@/lib/members/queries";
import { checkIn, registerGuest, removeGuestVisit } from "@/lib/members/leader-actions";
import { GUEST_VISIT_LIMIT } from "@/lib/members/seats";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { Card, Field, Select, fmtDate } from "@/components/members/fields";

export const metadata = { title: "Check-In" };

export default async function CheckInPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = await requireLeader();
  const meetings = (await recentMeetings(me.chapter_id, 16)).filter((m) => !m.cancelled).sort((a, b) => a.meets_on.localeCompare(b.meets_on));
  const today = todayCentral();
  const { m } = await searchParams;
  const meeting =
    meetings.find((x) => String(x.id) === m) ??
    meetings.find((x) => x.meets_on >= today) ??
    meetings[meetings.length - 1];

  if (!meeting) {
    return (
      <Card title="No meetings yet">
        <p>Add a meeting on the <Link href="/members/lead" className="font-bold text-blue">Leadership</Link> page first.</p>
      </Card>
    );
  }

  const [people, att, here, guests] = await Promise.all([
    chapterMembers(me.chapter_id),
    attendanceFor(meeting.id),
    guestsAt(meeting.id),
    guestsFor(me.chapter_id),
  ]);
  const present = new Map(att.map((a) => [a.member_id, a.present]));
  const hereIds = new Set(here.map((g) => g.id));
  const count = att.filter((a) => a.present).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {meetings.map((x) => (
          <Link key={x.id} href={`/members/lead/check-in?m=${x.id}`}
            className={`rounded-full px-4 py-2 text-sm font-bold ${x.id === meeting.id ? "bg-navy text-white" : "bg-white text-navy hover:bg-faint"}`}>
            {fmtDate(x.meets_on)}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card eyebrow={fmtDate(meeting.meets_on, { weekday: "long", month: "long", day: "numeric" })} title={`Members · ${count} of ${people.length} here`}>
          <ul className="divide-y divide-faint">
            {people.map((p) => {
              const state = present.get(p.id);
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-bold">{p.name}</p>
                    {p.business && <p className="text-sm text-navy/60">{p.business}</p>}
                  </div>
                  <div className="flex gap-2">
                    <form action={checkIn}>
                      <input type="hidden" name="meeting" value={meeting.id} /><input type="hidden" name="member" value={p.id} /><input type="hidden" name="present" value="1" />
                      <button aria-pressed={state === true} className={`rounded-full px-4 py-2 text-sm font-bold ${state === true ? "bg-tealink text-white" : "border-2 border-faint text-navy hover:border-tealink"}`}>Here</button>
                    </form>
                    <form action={checkIn}>
                      <input type="hidden" name="meeting" value={meeting.id} /><input type="hidden" name="member" value={p.id} /><input type="hidden" name="present" value="0" />
                      <button aria-pressed={state === false} className={`rounded-full px-4 py-2 text-sm font-bold ${state === false ? "bg-redink text-white" : "border-2 border-faint text-navy hover:border-redink"}`}>Absent</button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-6">
          <Card eyebrow="Guests" title={`Register a guest · ${here.length} today`}>
            <ActionForm action={registerGuest} className="space-y-4" resetOnSuccess>
              <input type="hidden" name="meeting" value={meeting.id} />
              <Select label="Returning guest?" name="guest" defaultValue="">
                <option value="">No, first visit (fill in below)</option>
                {guests.filter((g) => !hereIds.has(g.id)).map((g) => (
                  <option key={g.id} value={g.id}>{g.name} · {g.visits} visit{g.visits === 1 ? "" : "s"}{g.visits >= GUEST_VISIT_LIMIT ? " ⚠" : ""}</option>
                ))}
              </Select>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" name="name" />
                <Field label="Business" name="business" />
                <Field label="Email" name="email" type="email" />
                <Field label="Phone" name="phone" type="tel" />
              </div>
              <Select label="Invited by" name="invited_by" defaultValue="">
                <option value="">Nobody / walked in</option>
                {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
              <Submit>Check in guest</Submit>
            </ActionForm>
            {here.length > 0 && (
              <ul className="mt-5 divide-y divide-faint border-t border-faint">
                {here.map((g) => (
                  <li key={g.id} className="flex items-center justify-between py-2.5">
                    <span className="font-semibold">{g.name}{g.business ? <span className="font-normal text-navy/60"> · {g.business}</span> : null}</span>
                    <form action={removeGuestVisit}>
                      <input type="hidden" name="meeting" value={meeting.id} /><input type="hidden" name="guest" value={g.id} />
                      <button className="text-sm font-bold text-redink hover:underline">Remove</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card eyebrow="Guest tracker" title="All guests">
            <p className="mb-3 text-sm text-navy/65">Flagged at {GUEST_VISIT_LIMIT}+ visits: time for the membership conversation.</p>
            <ul className="divide-y divide-faint">
              {guests.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="font-semibold">{g.name}{g.business ? <span className="font-normal text-navy/60"> · {g.business}</span> : null}</p>
                    <p className="text-xs text-navy/55">{[g.invited_by_name && `Invited by ${g.invited_by_name}`, g.last_visit && `Last here ${fmtDate(g.last_visit)}`, g.email, g.phone].filter(Boolean).join(" · ")}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${g.visits >= GUEST_VISIT_LIMIT ? "bg-redink text-white" : "bg-wash text-navy"}`}>
                    {g.visits} visit{g.visits === 1 ? "" : "s"}
                  </span>
                </li>
              ))}
              {!guests.length && <li className="py-2 text-sm text-navy/60">No guests yet.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

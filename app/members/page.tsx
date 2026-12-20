import Link from "next/link";
import { requireMember } from "@/lib/members/dal";
import { bookDiscussion, materialsReleased, materialsList, attendance, bookForMonth, addMonths, LAUNCH_PHASE, ensureRecurringMeetings, roleDocId, spotlightDocId, meetingsBetween, pastBooks, posts, referralStats, spotlightsBetween, todayCentral, upcomingMeetings, wins } from "@/lib/members/queries";
import { Card, fmtDate, money } from "@/components/members/fields";
import { PostList } from "@/components/members/PostList";
import { BookCard } from "@/components/members/BookCard";
import { RoleDuties } from "@/components/members/RoleDuties";
import { chapters as allChapters } from "@/data/chapters";
import { canSeeMaterial, type Meeting } from "@/lib/members/db";
import { ReadingPicker } from "@/components/members/ReadingPicker";
import { chapterWeekday, curriculumTopic, meetingDateInWeek, nextHeldDate, planSlot, readingMonth, meetingEnd } from "@/lib/members/curriculum";

const dayKey = (d: string | Date) => (typeof d === "string" ? d : d.toISOString()).slice(0, 10);
const plusDays = (k: string, n: number) => { const d = new Date(`${k}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export const metadata = { title: "Home" };

export default async function MembersHome() {
  const me = await requireMember();
  await ensureRecurringMeetings(me.chapter_id);
  const spotDoc = await spotlightDocId();
  const allSeats = [...new Set(me.chapters.flatMap((c) => c.seats ?? (c.seat ? [c.seat] : [])))];
  const roleDocs = Object.fromEntries(await Promise.all(allSeats.map(async (st) => [st, await roleDocId(st)] as const)));
  const today = todayCentral();
  const weekday = chapterWeekday(me.chapter_id) ?? 4;
  const thisDate = meetingDateInWeek(today, weekday, 0);
  const nextDate = meetingDateInWeek(today, weekday, 1);
  // Recommended Reading moves to the next book the day after this chapter's Week 3 meeting.
  const nowTime = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Chicago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  const readKey = readingMonth(today, weekday, meetingEnd(me.chapter_id), nowTime);
  const [rows, upcoming, att, stats, feed, recentWins, book, files, upcomingBook, spots, archive] = await Promise.all([
    meetingsBetween(me.chapter_id, `${thisDate.slice(0, 7)}-01`, plusDays(thisDate, 90)),
    upcomingMeetings(me.chapter_id, 10),
    attendance(me),
    referralStats(me.id),
    posts(me.chapter_id, 6),
    wins(me.chapter_id, 5),
    bookForMonth(me.chapter_id, readKey),
    materialsList(me.chapter_id),
    bookForMonth(me.chapter_id, addMonths(readKey, 1)),
    spotlightsBetween(me.chapter_id, todayCentral(), "2999-12-31"),
    pastBooks(me.chapter_id, readKey),
  ]);
  const [discussed, discussedNext] = await Promise.all([
    book ? bookDiscussion(me.chapter_id, book.discuss_on) : null,
    upcomingBook ? bookDiscussion(me.chapter_id, upcomingBook.discuss_on) : null,
  ]);
  const cancelled = new Set(rows.filter((r) => r.cancelled).map((r) => dayKey(r.meets_on)));
  const weekFor = (date: string) => {
    const row = rows.find((r) => dayKey(r.meets_on) === date);
    const slot = planSlot(date, weekday);
    const topic = row?.title === LAUNCH_PHASE ? { title: LAUNCH_PHASE, detail: "" } : curriculumTopic(slot.month, row?.week ?? slot.week);
    return { date, row, off: cancelled.has(date), topic };
  };
  const weeks = [{ label: "This week", ...weekFor(thisDate) }, { label: "Next week", ...weekFor(nextDate) }];
  const backOn = weeks[1].off ? weekFor(nextHeldDate(nextDate, weekday, cancelled)) : null;
  const filesFor = (m?: Meeting) => m ? files.filter((f) => f.meeting_id === m.id && (me.role === "admin" || (canSeeMaterial(f.audience, me) && materialsReleased(f.meets_on)))) : [];

  const needsMembership = me.payment_status === "not set up" || me.payment_status === "past due" || me.payment_status === "cancelled";

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {allSeats.length > 0 && (
        <details className="group rounded-[var(--radius-panel)] bg-redink px-6 py-4 text-white lg:col-span-3">
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
            <span className="space-y-1">
              {me.chapters.filter((c) => (c.seats ?? []).length || c.seat).map((c) => (
                <span key={c.chapter_id} className="block text-lg font-bold">You are the {(c.seats?.length ? c.seats : [c.seat!]).join(" and the ")} for {allChapters.find((x) => x.id === c.chapter_id)?.name ?? c.chapter_id}</span>
              ))}
            </span>
            <span className="text-sm font-bold underline group-open:hidden">My duties as a leader ▾</span>
            <span className="hidden text-sm font-bold underline group-open:inline">Hide ▴</span>
          </summary>
          <div className="mt-4 space-y-6">
            {allSeats.map((seat) => (
              <RoleDuties key={seat} seat={seat} light docId={roleDocs[seat] ?? null} />
            ))}
          </div>
        </details>
      )}
      {stats.fresh > 0 && (
        <Link href="/members/referrals?tab=got" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] bg-tealink px-6 py-4 text-white lg:col-span-3">
          <span className="font-bold">You have {stats.fresh} new referral{stats.fresh > 1 ? "s" : ""} waiting</span>
          <span className="font-bold">See {stats.fresh > 1 ? "them" : "it"} →</span>
        </Link>
      )}
      {needsMembership && (
        <Link href="/members/profile" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] bg-navy px-6 py-4 text-white lg:col-span-3">
          <span className="font-bold">{me.payment_status === "past due" ? "Your last membership payment didn’t go through." : "Your membership isn’t set up yet."}</span>
          <span className="rounded-full bg-redink px-4 py-2 text-sm font-bold">{me.payment_status === "past due" ? "Update your card" : "Start your membership"}</span>
        </Link>
      )}
      <div className="space-y-6 lg:col-span-2">
        <section className="grid gap-6 sm:grid-cols-2">
          {weeks.map((w) => {
            const wf = filesFor(w.row);
            return (
              <Card key={w.label} eyebrow={w.label} title={w.off ? "No meeting" : w.topic.title}>
                <p className="text-lg font-bold text-blue">{fmtDate(w.date, { weekday: "long", month: "long", day: "numeric" })}</p>
                {w.off ? (
                  <p className="mt-1 text-navy/70">{w.row?.title.replace(/^No meeting\s*·\s*/, "")}</p>
                ) : (
                  <>
                    {w.topic.detail && <p className="mt-1 text-sm font-semibold text-navy/70">{w.topic.detail}</p>}
                    {w.topic.title === "Spotlights" && spotDoc && (
                      <a href={`/members/files/${spotDoc}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-bold text-blue hover:underline">How to prep for your Spotlight →</a>
                    )}
                    {w.row?.summary && <p className="mt-3 text-navy/80">{w.row.summary}</p>}
                    {w.row?.prep && (
                      <div className="mt-5 rounded-2xl border-l-4 border-redink bg-red/5 p-5">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-redink">Your work before the meeting</p>
                        <p className="mt-2 whitespace-pre-line text-navy">{w.row.prep}</p>
                      </div>
                    )}
                    {wf.length > 0 && (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {wf.map((f) => (
                          <a key={f.id} href={`/members/files/${f.id}`} className="rounded-full border-2 border-navy/20 px-4 py-2 text-sm font-bold text-navy hover:border-navy">
                            {f.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </>
                )}
                {w.label === "Next week" && backOn && (
                  <p className="mt-4 text-sm font-bold text-navy">Back {fmtDate(backOn.date, { weekday: "long", month: "long", day: "numeric" })} · {backOn.topic.title}</p>
                )}
              </Card>
            );
          })}
        </section>

        <ReadingPicker panels={[
          { key: "this", label: "This month", node: book ? <BookCard bare book={book} discussed={discussed} /> : <p className="text-navy/60">This month’s book hasn’t been posted yet.</p> },
          { key: "next", label: "Next month", node: upcomingBook ? <BookCard bare book={upcomingBook} next discussed={discussedNext} /> : <p className="text-navy/60">Next month’s book hasn’t been posted yet.</p> },
          ...(() => {
            const past = archive.filter((b) => b.id !== book?.id);
            return past.length
              ? past.map((b) => ({ key: `past-${b.id}`, label: `Archived · ${b.month}`, node: <BookCard bare book={b} /> }))
              : [{ key: "archive", label: "Archived months", node: <p className="text-navy/60">Past months’ books will show up here once this month ends.</p> }];
          })(),
        ]} />

        <Card eyebrow="Chapter news" title="Announcements, events and giveback">
          <PostList items={feed} />
        </Card>
      </div>

      <div className="space-y-6">
        <Card eyebrow="Your attendance" title={att.pct === null ? "Starts with your first meeting" : `${att.pct}%`}>
          {att.pct !== null && (
            <>
              <div className="h-3 overflow-hidden rounded-full bg-faint" role="img" aria-label={`${att.pct} percent attendance`}>
                <div className="h-full rounded-full bg-blue" style={{ width: `${att.pct}%` }} />
              </div>
              <p className="mt-3 text-sm text-navy/70">You’ve been at {att.attended} of {att.held} meetings since you joined.</p>
            </>
          )}
        </Card>

        <Card eyebrow="Referrals" title="Your numbers" action={<Link href="/members/referrals" className="text-sm font-bold text-blue hover:underline">Send one</Link>}>
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-wash p-3"><dt className="text-xs font-semibold text-navy/60">Given</dt><dd className="text-2xl font-extrabold">{stats.given}</dd></div>
            <div className="rounded-2xl bg-wash p-3"><dt className="text-xs font-semibold text-navy/60">Received</dt><dd className="text-2xl font-extrabold">{stats.received}</dd></div>
            <div className="rounded-2xl bg-wash p-3"><dt className="text-xs font-semibold text-navy/60">Closed</dt><dd className="text-xl font-extrabold">{money(stats.won_cents)}</dd></div>
          </dl>
        </Card>

        <Card eyebrow="Coming up" title="This month and next">
          <ul className="divide-y divide-faint">
            {upcoming.map((m) => (
              <li key={m.id} className={`py-3 ${m.cancelled ? "text-navy/45" : ""}`}>
                <p className="text-sm font-bold">{fmtDate(m.meets_on)}</p>
                <p className="text-sm">{m.title}</p>
              </li>
            ))}
            {!upcoming.length && <li className="py-3 text-sm text-navy/60">Nothing on the calendar yet.</li>}
          </ul>
        </Card>

        <Card eyebrow="Wins" title="Recent chapter wins" action={<Link href="/members/referrals#wins" className="text-sm font-bold text-blue hover:underline">Add yours</Link>}>
          <ul className="space-y-3">
            {recentWins.map((w) => (
              <li key={w.id} className="text-sm"><span className="font-bold">{w.name}:</span> {w.body}</li>
            ))}
            {!recentWins.length && <li className="text-sm text-navy/60">Be the first to post a win.</li>}
          </ul>
        </Card>

        {spots.length > 0 && (
          <Card eyebrow="Spotlights" title="Coming up" action={spotDoc ? <a href={`/members/files/${spotDoc}`} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-blue hover:underline">How to prep</a> : undefined}>
            <ul className="divide-y divide-faint">
              {spots.map((s) => (
                <li key={`${s.meeting_id}-${s.member_id}`} className="py-3">
                  <p className="text-sm font-bold">{s.name}</p>
                  <p className="text-sm text-navy/60">{fmtDate(s.meets_on)}{s.format ? ` · ${s.format}` : ""}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}

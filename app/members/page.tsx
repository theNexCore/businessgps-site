import Link from "next/link";
import { requireMember } from "@/lib/members/dal";
import { bookDiscussion, materialsReleased, materialsList, attendance, currentBook, nextBook, nextMeeting, posts, referralStats, spotlightsBetween, todayCentral, upcomingMeetings, wins } from "@/lib/members/queries";
import { Card, fmtDate, money } from "@/components/members/fields";
import { PostList } from "@/components/members/PostList";
import { BookCard } from "@/components/members/BookCard";
import { canSeeMaterial } from "@/lib/members/db";

export const metadata = { title: "Home" };

export default async function MembersHome() {
  const me = await requireMember();
  const [meeting, upcoming, att, stats, feed, recentWins, book, files, upcomingBook, spots] = await Promise.all([
    nextMeeting(me.chapter_id),
    upcomingMeetings(me.chapter_id, 10),
    attendance(me),
    referralStats(me.id),
    posts(me.chapter_id, 6),
    wins(me.chapter_id, 5),
    currentBook(me.chapter_id),
    materialsList(me.chapter_id),
    nextBook(me.chapter_id),
    spotlightsBetween(me.chapter_id, todayCentral(), "2999-12-31"),
  ]);
  const [discussed, discussedNext] = await Promise.all([
    book ? bookDiscussion(me.chapter_id, book.discuss_on) : null,
    upcomingBook ? bookDiscussion(me.chapter_id, upcomingBook.discuss_on) : null,
  ]);
  const weekFiles = meeting ? files.filter((f) => f.meeting_id === meeting.id && (me.role === "admin" || (canSeeMaterial(f.audience, me) && materialsReleased(f.meets_on)))) : [];

  const needsMembership = me.payment_status === "not set up" || me.payment_status === "past due" || me.payment_status === "cancelled";

  return (
    <div className="grid gap-6 lg:grid-cols-3">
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
        <Card eyebrow="This week" title={meeting ? meeting.title : "No meeting scheduled"}>
          {meeting ? (
            <>
              <p className="text-lg font-bold text-blue">{fmtDate(meeting.meets_on, { weekday: "long", month: "long", day: "numeric" })}</p>
              {meeting.focus && <p className="mt-1 text-sm font-semibold uppercase tracking-wider text-navy/60">{meeting.focus}</p>}
              {meeting.summary && <p className="mt-3 text-navy/80">{meeting.summary}</p>}
              {meeting.prep && (
                <div className="mt-5 rounded-2xl border-l-4 border-redink bg-red/5 p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-redink">Your work before the meeting</p>
                  <p className="mt-2 whitespace-pre-line text-navy">{meeting.prep}</p>
                </div>
              )}
              {weekFiles.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {weekFiles.map((f) => (
                    <a key={f.id} href={`/members/files/${f.id}`} className="rounded-full border-2 border-navy/20 px-4 py-2 text-sm font-bold text-navy hover:border-navy">
                      {f.title}
                    </a>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-navy/60">Your Chapter Lead hasn’t posted the next meeting yet.</p>
          )}
        </Card>

        {book && <BookCard book={book} discussed={discussed} />}
        {upcomingBook && <BookCard book={upcomingBook} next discussed={discussedNext} />}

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
          <Card eyebrow="Spotlights" title="Coming up">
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

import "server-only";
import { chapters } from "@/data/chapters";
import { chapterWeekday, curriculumTopic, meetingDateInWeek, nextHeldDate, planSlot } from "./curriculum";
import { sql, sqlRaw, MEMBER_COLUMNS, type Book, type Meeting, type Member, type MaterialRow, type Post, type Referral } from "./db";

/** Today in Central time, as YYYY-MM-DD. Meetings are local-date events. */
export function todayCentral(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
}

export function chapterMembers(chapterId: string, includePending = false) {
  return sqlRaw<Member>(
    `SELECT ${MEMBER_COLUMNS}, '[]'::json AS chapters
     FROM members m JOIN member_chapters mc ON mc.member_id = m.id AND mc.chapter_id = $1
     WHERE m.status = 'active' OR ($2 AND m.status = 'pending')
     ORDER BY m.name`,
    [chapterId, includePending],
  );
}

export async function nextMeeting(chapterId: string): Promise<Meeting | null> {
  const rows = await sql<Meeting>`
    SELECT * FROM meetings WHERE chapter_id = ${chapterId} AND meets_on >= ${todayCentral()} AND NOT cancelled
      AND meets_on <= ${memberHorizon()}::date
    ORDER BY meets_on LIMIT 1`;
  return rows[0] ?? null;
}

/** Last day members can see on the calendar: the end of next month (in December, through January). */
export function memberHorizon(today = todayCentral()): string {
  const [y, m] = today.split("-").map(Number);
  const end = new Date(Date.UTC(y, m + 1, 0)); // day 0 = last day of the month before
  return end.toISOString().slice(0, 10);
}

/** Upcoming meetings. Members only see through memberHorizon(); leaders can pass no horizon. */
/** Today's meeting in this chapter, if there is one. */
export async function todaysMeeting(chapterId: string): Promise<Meeting | null> {
  const rows = await sql<Meeting>`
    SELECT * FROM meetings WHERE chapter_id = ${chapterId} AND meets_on = ${todayCentral()} AND NOT cancelled LIMIT 1`;
  return rows[0] ?? null;
}

export function upcomingMeetings(chapterId: string, limit = 6, horizon: string | null = memberHorizon()) {
  return sql<Meeting>`
    SELECT * FROM meetings WHERE chapter_id = ${chapterId} AND meets_on >= ${todayCentral()}
      AND (${horizon}::date IS NULL OR meets_on <= ${horizon}::date)
    ORDER BY meets_on LIMIT ${limit}`;
}

export function recentMeetings(chapterId: string, limit = 12) {
  return sql<Meeting>`
    SELECT * FROM meetings WHERE chapter_id = ${chapterId}
    ORDER BY abs(meets_on - ${todayCentral()}::date), meets_on DESC LIMIT ${limit}`;
}

/** Last meeting + next upcoming meeting, for the check-in date picker.
 *  "Next" is determined by today's date in Central time, so the upcoming
 *  meeting rolls in at midnight the night before it occurs. */
export async function checkInMeetings(chapterId: string): Promise<Meeting[]> {
  const today = todayCentral();
  const [last, next] = await Promise.all([
    sql<Meeting>`
      SELECT * FROM meetings
      WHERE chapter_id = ${chapterId} AND cancelled = false AND meets_on < ${today}
      ORDER BY meets_on DESC LIMIT 1`,
    sql<Meeting>`
      SELECT * FROM meetings
      WHERE chapter_id = ${chapterId} AND cancelled = false AND meets_on >= ${today}
      ORDER BY meets_on ASC LIMIT 1`,
  ]);
  // Return in descending order (newest first) so the picker shows next → last
  return [...next, ...last];
}

/**
 * Attendance rate: meetings attended ÷ meetings held (not cancelled, already
 * happened, on or after the member joined, and where attendance was taken).
 */
export async function attendance(member: Member) {
  const rows = await sql<{ held: number; attended: number }>`
    SELECT count(*)::int AS held,
           count(*) FILTER (WHERE a.present)::int AS attended
    FROM meetings mt
    LEFT JOIN attendance a ON a.meeting_id = mt.id AND a.member_id = ${member.id}
    WHERE mt.chapter_id = ${member.chapter_id} AND NOT mt.cancelled
      AND mt.meets_on <= ${todayCentral()} AND mt.meets_on >= ${member.joined_on}
      AND EXISTS (SELECT 1 FROM attendance x WHERE x.meeting_id = mt.id)`;
  const { held, attended } = rows[0] ?? { held: 0, attended: 0 };
  return { held, attended, pct: held ? Math.round((attended / held) * 100) : null };
}

export function referralsFor(memberId: number) {
  return sql<Referral>`
    SELECT r.*, f.name AS from_name, t.name AS to_name
    FROM referrals r JOIN members f ON f.id = r.from_member JOIN members t ON t.id = r.to_member
    WHERE r.from_member = ${memberId} OR r.to_member = ${memberId}
    ORDER BY r.created_at DESC`;
}

export async function referralStats(memberId: number) {
  const rows = await sql<{ given: number; received: number; fresh: number; won_cents: number }>`
    SELECT count(*) FILTER (WHERE from_member = ${memberId})::int AS given,
           count(*) FILTER (WHERE to_member = ${memberId} AND status = 'new')::int AS fresh,
           count(*) FILTER (WHERE to_member = ${memberId})::int AS received,
           coalesce(sum(value_cents) FILTER (WHERE to_member = ${memberId} AND status = 'won'), 0)::int AS won_cents
    FROM referrals WHERE from_member = ${memberId} OR to_member = ${memberId}`;
  return rows[0];
}

export function posts(chapterId: string, limit = 20) {
  return sql<Post>`
    SELECT p.*, m.name AS author FROM posts p LEFT JOIN members m ON m.id = p.posted_by
    WHERE p.chapter_id = ${chapterId} OR p.chapter_id IS NULL
    ORDER BY p.pinned DESC, coalesce(p.event_on, p.created_at::date) DESC, p.created_at DESC
    LIMIT ${limit}`;
}

export function wins(chapterId: string, limit = 20) {
  return sql<{ id: number; body: string; created_at: Date; name: string; member_id: number }>`
    SELECT w.id, w.body, w.created_at, w.member_id, m.name FROM wins w JOIN members m ON m.id = w.member_id
    WHERE w.chapter_id = ${chapterId} ORDER BY w.created_at DESC LIMIT ${limit}`;
}

export function materialsList(chapterId: string) {
  return sql<MaterialRow>`
    SELECT m.id, m.title, m.filename, m.audience, m.chapter_id, m.month, m.note, m.size_bytes, m.uploaded_at,
           mt.id AS meeting_id, mt.meets_on, mt.title AS meeting_title, m.slot, m.week
    FROM materials m
    -- A file is tied to one meeting, or to "week N of a month", which lands on this chapter's meeting that week.
    LEFT JOIN meetings mt ON mt.id = m.meeting_id
      OR (m.meeting_id IS NULL AND m.week IS NOT NULL AND mt.chapter_id = ${chapterId} AND NOT mt.cancelled
          -- Week numbers follow the 4-4-5 plan: week 1 can fall a few days before the month, week 5 a few days after.
          AND COALESCE(mt.week, ceil(extract(day FROM mt.meets_on) / 7)) = m.week
          AND to_char(mt.meets_on + CASE WHEN mt.week = 1 THEN 6 WHEN mt.week = 5 THEN -6 ELSE 0 END, 'FMMonth YYYY') = m.month)
    WHERE (m.chapter_id = ${chapterId} OR (m.chapter_id IS NULL AND (
        -- Chapters that haven't launched get only the Recommended Reading (book summary + audio), not the shared curriculum.
        NOT EXISTS (SELECT 1 FROM chapter_status cs WHERE cs.chapter_id = ${chapterId} AND cs.status = 'pre-launch')
        OR EXISTS (SELECT 1 FROM books bk WHERE m.id IN (bk.summary_material_id, bk.audio_material_id, bk.audio_alt_material_id)))))
    ORDER BY m.uploaded_at DESC`;
}

/** "January 2027" → "2027-01"; anything unreadable → null. */
export function bookMonthKey(month: string): string | null {
  const d = new Date(`1 ${month.trim()}`);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * The book for this month. Books can be saved ahead: January's book stays
 * hidden until January 1, then replaces December's on its own.
 */
export async function currentBook(chapterId: string): Promise<Book | null> {
  const rows = await sql<Book>`
    SELECT b.*,
      m.duration_seconds AS audio_male_duration,
      f.duration_seconds AS audio_female_duration
    FROM books b
    LEFT JOIN materials m ON m.id = b.audio_material_id
    LEFT JOIN materials f ON f.id = b.audio_alt_material_id
    WHERE b.chapter_id = ${chapterId} OR b.chapter_id IS NULL
    ORDER BY b.created_at DESC, (b.chapter_id IS NULL)`;
  const thisMonth = todayCentral().slice(0, 7);
  const exact = rows.find((b) => bookMonthKey(b.month) === thisMonth);
  if (exact) return exact;
  return rows.find((b) => { const k = bookMonthKey(b.month); return !k || k <= thisMonth; }) ?? null;
}

/** Every active (and optionally pending) member across all chapters, for admins. */
export function allMembers(includePending = false) {
  return sqlRaw<Member>(
    `SELECT m.id, m.email, m.name, m.business, m.industry, m.phone, m.website, m.bio, m.ideal_referral,
            m.chapter_id, NULL AS seat, m.role, m.status, m.must_change_password, m.payment_status, m.paid_through, m.created_at::date::text AS joined_on,
            '[]'::json AS chapters
     FROM members m WHERE m.status = 'active' OR ($1 AND m.status = 'pending') ORDER BY m.name`,
    [includePending],
  );
}

export function paymentsFor(memberId: number) {
  return sql<{ id: number; amount_cents: number; paid_on: string; method: string; note: string | null; square_invoice_id: string | null }>`
    SELECT id, amount_cents, paid_on, method, note, square_invoice_id FROM payments WHERE member_id = ${memberId}
    ORDER BY paid_on DESC, id DESC`;
}

export function paymentTotals(ids: number[]) {
  return sql<{ member_id: number; total_cents: number; last_paid: string | null }>`
    SELECT member_id, sum(amount_cents)::int AS total_cents, max(paid_on) AS last_paid
    FROM payments WHERE member_id = ANY(${ids}) GROUP BY member_id`;
}

/** Every meeting this member could have attended in a chapter, with what was recorded. */
export function attendanceHistory(memberId: number, chapterId: string) {
  return sql<{ id: number; meets_on: string; title: string; present: boolean | null; taken: boolean }>`
    SELECT mt.id, mt.meets_on, mt.title, a.present,
           EXISTS (SELECT 1 FROM attendance x WHERE x.meeting_id = mt.id) AS taken
    FROM meetings mt
    JOIN member_chapters mc ON mc.member_id = ${memberId} AND mc.chapter_id = mt.chapter_id
    LEFT JOIN attendance a ON a.meeting_id = mt.id AND a.member_id = ${memberId}
    WHERE mt.chapter_id = ${chapterId} AND NOT mt.cancelled AND mt.meets_on <= ${todayCentral()} AND mt.meets_on >= mc.joined_on
    ORDER BY mt.meets_on DESC`;
}

/** Every referral between members of a chapter, newest first (for leaders). */
export function chapterReferrals(chapterId: string, limit = 50) {
  return sql<Referral>`
    SELECT r.*, f.name AS from_name, t.name AS to_name
    FROM referrals r JOIN members f ON f.id = r.from_member JOIN members t ON t.id = r.to_member
    WHERE EXISTS (SELECT 1 FROM member_chapters mc WHERE mc.member_id = r.from_member AND mc.chapter_id = ${chapterId})
      AND EXISTS (SELECT 1 FROM member_chapters mc WHERE mc.member_id = r.to_member AND mc.chapter_id = ${chapterId})
    ORDER BY r.created_at DESC LIMIT ${limit}`;
}

/**
 * Weekly materials unlock on the 20th of the month before their meeting
 * (January's leader guides and handouts appear on December 20). Admins see everything.
 */
export function materialsReleased(meetsOn: string | null, today = todayCentral()): boolean {
  if (!meetsOn) return true;
  const [y, m] = meetsOn.split("-").map(Number);
  const release = new Date(Date.UTC(y, m - 2, 20)).toISOString().slice(0, 10);
  return today >= release;
}

/** Spotlights for this chapter's meetings in a date range. */
/** A chapter's upcoming Week 3 (Spotlight) meetings for the next year, for scheduling spotlights. */
export function upcomingSpotlightMeetings(chapterId: string) {
  return sql<{ id: number; meets_on: string; title: string | null }>`
    SELECT id, meets_on, title FROM meetings
    WHERE chapter_id = ${chapterId} AND week = 3 AND NOT coalesce(cancelled, false)
      AND meets_on >= ${todayCentral()}::date AND meets_on < ${todayCentral()}::date + interval '13 months'
    ORDER BY meets_on`;
}

export function spotlightsBetween(chapterId: string, from: string, to: string) {
  return sql<{ meeting_id: number; meets_on: string; member_id: number; name: string; business: string | null; format: string | null }>`
    SELECT s.meeting_id, mt.meets_on, s.member_id, m.name, m.business, s.format
    FROM spotlights s JOIN meetings mt ON mt.id = s.meeting_id JOIN members m ON m.id = s.member_id
    WHERE mt.chapter_id = ${chapterId} AND mt.meets_on BETWEEN ${from}::date AND ${to}::date
    ORDER BY mt.meets_on, m.name`;
}

/** Each member's most recent spotlight date in this chapter (past or scheduled). */
export function lastSpotlights(chapterId: string) {
  return sql<{ member_id: number; last_on: string | null; next_on: string | null }>`
    SELECT s.member_id,
           max(mt.meets_on) FILTER (WHERE mt.meets_on <= ${todayCentral()}) AS last_on,
           min(mt.meets_on) FILTER (WHERE mt.meets_on > ${todayCentral()}) AS next_on
    FROM spotlights s JOIN meetings mt ON mt.id = s.meeting_id
    WHERE mt.chapter_id = ${chapterId} GROUP BY s.member_id`;
}

export type ChapterState = { chapter_id: string; status: "pre-launch" | "launched"; launched_on: string | null };

export async function chapterStates(): Promise<ChapterState[]> {
  return sql<ChapterState>`SELECT chapter_id, status, launched_on FROM chapter_status`;
}

export async function chapterLaunched(chapterId: string): Promise<boolean> {
  const r = await sql<{ status: string }>`SELECT status FROM chapter_status WHERE chapter_id = ${chapterId}`;
  return r[0]?.status !== "pre-launch"; // unknown chapters bill normally
}

export function deniedMembers() {
  return sql<{ id: number; name: string; email: string; phone: string | null; chapter_id: string; denied_reason: string | null; denied_at: Date | null; denied_by_name: string | null }>`
    SELECT m.id, m.name, m.email, m.phone, m.chapter_id, m.denied_reason, m.denied_at, d.name AS denied_by_name
    FROM members m LEFT JOIN members d ON d.id = m.denied_by WHERE m.status = 'denied' ORDER BY m.denied_at DESC NULLS LAST`;
}

/** Retire Chapter Launch Coach seats six months after each chapter's launch. Cheap; safe to run often. */
export async function retireLaunchCoaches() {
  await sql`
    UPDATE member_chapters mc SET seat = NULL
    FROM chapter_status cs
    WHERE cs.chapter_id = mc.chapter_id AND mc.seat = 'Chapter Launch Coach'
      AND cs.status = 'launched' AND cs.launched_on IS NOT NULL
      AND cs.launched_on + interval '6 months' <= ${todayCentral()}::date`;
}

export function membershipsFor(ids: number[]) {
  return sql<{ member_id: number; chapter_id: string; seat: string | null }>`
    SELECT member_id, chapter_id, seat FROM member_chapters WHERE member_id = ANY(${ids}) ORDER BY joined_on`;
}

export function attendanceFor(meetingId: number) {
  return sql<{ member_id: number; present: boolean }>`SELECT member_id, present FROM attendance WHERE meeting_id = ${meetingId}`;
}

export function guestsFor(chapterId: string) {
  return sql<{ id: number; name: string; business: string | null; email: string | null; phone: string | null; invited_by_name: string | null; visits: number; last_visit: string | null }>`
    SELECT g.id, g.name, g.business, g.email, g.phone, m.name AS invited_by_name,
           (count(v.meeting_id) + g.prior_visits)::int AS visits,
           GREATEST(max(mt.meets_on), g.last_seen_on) AS last_visit
    FROM guests g
    LEFT JOIN members m ON m.id = g.invited_by
    LEFT JOIN guest_visits v ON v.guest_id = g.id
    LEFT JOIN meetings mt ON mt.id = v.meeting_id
    WHERE g.chapter_id = ${chapterId}
    GROUP BY g.id, m.name ORDER BY GREATEST(max(mt.meets_on), g.last_seen_on) DESC NULLS LAST, g.name`;
}

export function guestsAt(meetingId: number) {
  return sql<{ id: number; name: string; business: string | null }>`
    SELECT g.id, g.name, g.business FROM guest_visits v JOIN guests g ON g.id = v.guest_id
    WHERE v.meeting_id = ${meetingId} ORDER BY g.name`;
}

/** Guests who have ever attended this meeting (by meeting_id), with full visit count across all meetings. */
export function guestsForMeeting(meetingId: number) {
  return sql<{ id: number; name: string; business: string | null; email: string | null; phone: string | null; invited_by_name: string | null; visits: number; last_visit: string | null }>`
    SELECT g.id, g.name, g.business, g.email, g.phone, m.name AS invited_by_name,
           (count(v2.meeting_id) + g.prior_visits)::int AS visits,
           GREATEST(max(mt2.meets_on), g.last_seen_on) AS last_visit
    FROM guests g
    -- must have visited this specific meeting
    JOIN guest_visits v ON v.guest_id = g.id AND v.meeting_id = ${meetingId}
    LEFT JOIN members m ON m.id = g.invited_by
    -- total visits across all meetings
    LEFT JOIN guest_visits v2 ON v2.guest_id = g.id
    LEFT JOIN meetings mt2 ON mt2.id = v2.meeting_id
    GROUP BY g.id, m.name ORDER BY g.name`;
}

export function chapterAttendance(chapterId: string) {
  return sql<{ member_id: number; held: number; attended: number }>`
    SELECT m.id AS member_id,
           count(mt.id)::int AS held,
           count(mt.id) FILTER (WHERE a.present)::int AS attended
    FROM members m
    JOIN member_chapters mc ON mc.member_id = m.id AND mc.chapter_id = ${chapterId}
    LEFT JOIN meetings mt ON mt.chapter_id = mc.chapter_id AND NOT mt.cancelled
      AND mt.meets_on <= ${todayCentral()} AND mt.meets_on >= mc.joined_on
      AND EXISTS (SELECT 1 FROM attendance x WHERE x.meeting_id = mt.id)
    LEFT JOIN attendance a ON a.meeting_id = mt.id AND a.member_id = m.id
    WHERE m.status = 'active'
    GROUP BY m.id`;
}

/** Who holds the Chapter Lead seat in each chapter, for the public Chapters page. */
export async function chapterLeads(): Promise<Record<string, string>> {
  const rows = await sql<{ chapter_id: string; name: string }>`
    SELECT mc.chapter_id, m.name FROM member_chapters mc JOIN members m ON m.id = mc.member_id
    WHERE mc.seat = 'Chapter Lead' AND m.status = 'active'`;
  return Object.fromEntries(rows.map((r) => [r.chapter_id, r.name]));
}

/** "2027-01" → "January 2027". */
export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** "2026-12" → "2027-01". */
export function addMonths(key: string, n: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** The book saved for one month (the chapter's own pick first, else the all-chapters pick). */
export async function bookForMonth(chapterId: string, key: string): Promise<Book | null> {
  const rows = await sql<Book>`
    SELECT b.*,
      m.duration_seconds AS audio_male_duration,
      f.duration_seconds AS audio_female_duration
    FROM books b
    LEFT JOIN materials m ON m.id = b.audio_material_id
    LEFT JOIN materials f ON f.id = b.audio_alt_material_id
    WHERE b.chapter_id = ${chapterId} OR b.chapter_id IS NULL
    ORDER BY (b.chapter_id IS NULL), b.created_at DESC`;
  return rows.find((b) => bookMonthKey(b.month) === key) ?? null;
}

/** Next month's book, once members can see next month (the 20th, same as materials). */
export async function nextBook(chapterId: string): Promise<Book | null> {
  const today = todayCentral();
  if (Number(today.slice(8, 10)) < 20) return null;
  return bookForMonth(chapterId, addMonths(today.slice(0, 7), 1));
}

/** Every meeting in one calendar month. */
export function meetingsInMonth(chapterId: string, key: string) {
  return sql<Meeting>`
    SELECT * FROM meetings WHERE chapter_id = ${chapterId}
      AND meets_on >= ${key + "-01"}::date AND meets_on < (${key + "-01"}::date + interval '1 month')
    ORDER BY meets_on`;
}

/** Meetings for a chapter in a given calendar year, including cancelled ones for the calendar. */
export type ChapterMeeting = {
  id: number;
  meets_on: string;
  title: string;
  event_type: string | null;
  location: string | null;
  cancelled: boolean;
  week: number | null;
};

export function chapterMeetingsInYear(chapterId: string, year: number) {
  return sql<ChapterMeeting>`
    SELECT id, meets_on, title, event_type, location, cancelled, week FROM meetings
    WHERE chapter_id = ${chapterId}
      AND meets_on >= ${`${year}-01-01`}::date
      AND meets_on <= ${`${year}-12-31`}::date
    ORDER BY meets_on`;
}

/** Open "need a referral" posts across every chapter, newest first. */
export function openNeeds() {
  return sql<{ id: number; member_id: number; name: string; business: string | null; email: string; phone: string | null; chapter_id: string; need: string; details: string | null; created_at: Date }>`
    SELECT n.id, n.member_id, m.name, m.business, m.email, m.phone, n.chapter_id, n.need, n.details, n.created_at
    FROM referral_needs n JOIN members m ON m.id = n.member_id
    WHERE NOT n.closed AND m.status = 'active' AND n.created_at > now() - interval '90 days'
    ORDER BY n.created_at DESC LIMIT 100`;
}

/**
 * When this chapter discusses a book. The book's discussion date only marks the week
 * of the month (the same in every chapter); each chapter's own meeting that week is the date.
 */
export async function bookDiscussion(chapterId: string, discussOn: string | null): Promise<string | null> {
  if (!discussOn) return null;
  const key = discussOn.slice(0, 7);
  const week = Math.ceil(Number(discussOn.slice(8, 10)) / 7);
  const meetings = (await meetingsInMonth(chapterId, key)).filter((m) => !m.cancelled);
  const m = meetings[week - 1];
  if (m) {
    const d = new Date(`${m.meets_on}T12:00:00Z`);
    return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  }
  return `${monthLabel(key).split(" ")[0]}, week ${week}`;
}

export async function pendingEvents(chapterId: string) {
  return sql<{
    id: number;
    meets_on: string;
    title: string;
    event_type: string | null;
    description: string | null;
    location: string | null;
    submitted_at: string;
    submitter_name: string | null;
  }>`
    SELECT m.id, m.meets_on, m.title, m.event_type, m.description, m.location, m.submitted_at,
           mb.name AS submitter_name
    FROM meetings m
    LEFT JOIN members mb ON mb.id = m.created_by
    WHERE m.chapter_id = ${chapterId} AND m.status = 'pending'
    ORDER BY m.meets_on`;
}

/** All books with their monthly materials, oldest first, for the archive page. */
export async function archiveBooks(chapterId: string): Promise<Array<Book & { materials: MaterialRow[] }>> {
  const [books, materials] = await Promise.all([
    sql<Book>`SELECT * FROM books WHERE chapter_id = ${chapterId} OR chapter_id IS NULL ORDER BY month DESC`,
    sql<MaterialRow>`
      SELECT m.id, m.title, m.filename, m.audience, m.chapter_id, m.month, m.note, m.size_bytes,
             m.uploaded_at, m.slot, m.week, NULL::int AS meeting_id, NULL::text AS meets_on, NULL::text AS meeting_title
      FROM materials m
      WHERE (m.chapter_id = ${chapterId} OR (m.chapter_id IS NULL AND (
        -- Chapters that haven't launched get only the Recommended Reading (book summary + audio), not the shared curriculum.
        NOT EXISTS (SELECT 1 FROM chapter_status cs WHERE cs.chapter_id = ${chapterId} AND cs.status = 'pre-launch')
        OR EXISTS (SELECT 1 FROM books bk WHERE m.id IN (bk.summary_material_id, bk.audio_material_id, bk.audio_alt_material_id)))))
        AND m.meeting_id IS NULL AND m.month IS NOT NULL
      ORDER BY m.month DESC, m.uploaded_at DESC`,
  ]);
  return books.map((b) => ({
    ...b,
    materials: materials.filter((m) => m.month === b.month),
  }));
}

/** Every meeting row (cancelled included) between two dates. */
export function meetingsBetween(chapterId: string, from: string, to: string) {
  return sql<Meeting>`
    SELECT * FROM meetings WHERE chapter_id = ${chapterId}
      AND meets_on >= ${from}::date AND meets_on <= ${to}::date
    ORDER BY meets_on`;
}

/** Books from months before this one, newest first (one per month, chapter pick first). */
export async function pastBooks(chapterId: string, before?: string): Promise<Book[]> {
  const rows = await sql<Book>`
    SELECT b.*,
      m.duration_seconds AS audio_male_duration,
      f.duration_seconds AS audio_female_duration
    FROM books b
    LEFT JOIN materials m ON m.id = b.audio_material_id
    LEFT JOIN materials f ON f.id = b.audio_alt_material_id
    WHERE b.chapter_id = ${chapterId} OR b.chapter_id IS NULL
    ORDER BY (b.chapter_id IS NULL), b.created_at DESC`;
  const thisMonth = before ?? todayCentral().slice(0, 7);
  const seen = new Set<string>();
  return rows
    .filter((b) => {
      const k = bookMonthKey(b.month);
      if (!k || k >= thisMonth || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => (bookMonthKey(b.month)! > bookMonthKey(a.month)! ? 1 : -1));
}

/**
 * Every chapter meets every week: make sure a meeting row exists for each of the
 * chapter's meeting days for the next ~13 months. Existing rows (including ones a
 * chapter cancelled or renamed) are never touched. Runs at most once a day per chapter.
 */
export const LAUNCH_PHASE = "Launch Phase";
const ensured = new Map<string, string>();
/** No chapter meets the week of Christmas or the week of New Year's Day (Sunday to Saturday). */
function holidayBreak(date: string): string | null {
  const d = new Date(date + "T12:00:00Z");
  const sun = new Date(d.getTime() - d.getUTCDay() * 86400000);
  for (let i = 0; i < 7; i++) {
    const md = new Date(sun.getTime() + i * 86400000).toISOString().slice(5, 10);
    if (md === "12-25") return "Christmas break";
    if (md === "01-01") return "New Year's break";
  }
  return null;
}

export async function ensureRecurringMeetings(chapterId: string, force = false): Promise<void> {
  const today = todayCentral();
  if (!force && ensured.get(chapterId) === today) return;
  const weekday = chapterWeekday(chapterId);
  if (weekday === null) return;
  // Before launch every meeting is "Launch Phase". After launch, the curriculum starts the month after the launch month.
  const st = (await sql<{ status: string; launched_on: string | null }>`
    SELECT status, launched_on::text FROM chapter_status WHERE chapter_id = ${chapterId}`)[0];
  const startMonth = !st ? "0000-00" : st.status === "pre-launch" || !st.launched_on ? "9999-99" : addMonths(st.launched_on.slice(0, 7), 1);
  const dates: string[] = [], titles: string[] = [], focuses: (string | null)[] = [], weeks: number[] = [], cancels: boolean[] = [];
  let date = nextHeldDate(today, weekday, new Set());
  for (let i = 0; i < 57; i++) {
    const slot = planSlot(date, weekday);
    const launched = slot.month >= startMonth;
    const holiday = holidayBreak(date);
    const topic = holiday ? { title: `No meeting · ${holiday}`, detail: "" } : launched ? curriculumTopic(slot.month, slot.week) : { title: LAUNCH_PHASE, detail: "" };
    dates.push(date);
    titles.push(topic.title);
    focuses.push(topic.detail || null);
    weeks.push(launched && !holiday ? slot.week : 0);
    cancels.push(!!holiday);
    date = meetingDateInWeek(date, weekday, 1);
  }
  await sql`
    INSERT INTO meetings (chapter_id, meets_on, title, focus, week, cancelled)
    SELECT ${chapterId}, d, t, f, NULLIF(w, 0), c
    FROM unnest(${dates}::date[], ${titles}::text[], ${focuses}::text[], ${weeks}::int[], ${cancels}::boolean[]) AS x(d, t, f, w, c)
    ON CONFLICT (chapter_id, meets_on) DO UPDATE SET title = EXCLUDED.title, focus = EXCLUDED.focus, week = EXCLUDED.week
      -- Once a chapter launches, its untouched "Launch Phase" meetings switch to the curriculum.
      WHERE meetings.title = ${LAUNCH_PHASE} AND EXCLUDED.title <> ${LAUNCH_PHASE} AND NOT meetings.cancelled`;
  ensured.set(chapterId, today);
}

/** Run ensureRecurringMeetings for every chapter on the site. */
export async function ensureAllChapterMeetings(): Promise<void> {
  await Promise.all(chapters.map((c) => ensureRecurringMeetings(c.id).catch(() => {})));
}

export type GlanceRow = {
  id: number; name: string; chapter_id: string; payment_status: string;
  last_paid: string | null; last_amount: number | null; total_cents: number;
  recurring: boolean; paid_through: string | null; lapsed: boolean;
  leadership: boolean; member_signed: boolean; leader_signed: boolean;
};

/**
 * One row per active member with where their membership stands. "Paid through" is the later of
 * the saved date and one month after their last payment; "lapsed" means that date has passed
 * while they're not comped.
 */
export async function membersAtAGlance(chapterId: string | null): Promise<GlanceRow[]> {
  const rows = await sql<Omit<GlanceRow, "lapsed">>`
    SELECT m.id, m.name, m.chapter_id, m.payment_status,
           lp.paid_on::text AS last_paid, lp.amount_cents AS last_amount,
           COALESCE(t.total, 0)::int AS total_cents,
           (m.square_subscription_id IS NOT NULL) AS recurring,
           GREATEST(m.paid_through, (lp.paid_on + interval '1 month' - interval '1 day')::date)::text AS paid_through,
           (m.role <> 'member' OR EXISTS (SELECT 1 FROM member_chapters x WHERE x.member_id = m.id AND x.seat IS NOT NULL)) AS leadership,
           (EXISTS (SELECT 1 FROM member_docs d WHERE d.member_id = m.id AND d.kind = 'member-expectations')
             OR EXISTS (SELECT 1 FROM member_signatures g WHERE g.member_id = m.id AND g.kind = 'member-expectations')) AS member_signed,
           (EXISTS (SELECT 1 FROM member_docs d WHERE d.member_id = m.id AND d.kind = 'leadership-expectations')
             OR EXISTS (SELECT 1 FROM member_signatures g WHERE g.member_id = m.id AND g.kind = 'leadership-expectations')) AS leader_signed
    FROM members m
    LEFT JOIN LATERAL (SELECT paid_on, amount_cents FROM payments p WHERE p.member_id = m.id ORDER BY paid_on DESC LIMIT 1) lp ON true
    LEFT JOIN LATERAL (SELECT sum(amount_cents) AS total FROM payments p WHERE p.member_id = m.id) t ON true
    WHERE m.status = 'active'
      AND (${chapterId}::text IS NULL OR EXISTS (SELECT 1 FROM member_chapters mc WHERE mc.member_id = m.id AND mc.chapter_id = ${chapterId}))
    ORDER BY m.name`;
  const today = todayCentral();
  return rows
    .map((r) => ({ ...r, lapsed: r.payment_status !== "comped" && (r.payment_status === "past due" || (!!r.paid_through && r.paid_through < today) || (!r.paid_through && r.payment_status !== "current")) }))
    .sort((a, b) => Number(b.lapsed) - Number(a.lapsed) || (a.paid_through ?? "").localeCompare(b.paid_through ?? ""));
}

/**
 * Members marked current with no monthly autopay whose paid month has run out become past due.
 * (Members on a Square subscription are kept current by the Square webhook.) Once a day.
 */
let lapsedChecked = "";
export async function markLapsedMembers(): Promise<void> {
  const today = todayCentral();
  if (lapsedChecked === today) return;
  await sql`
    UPDATE members m SET payment_status = 'past due'
    WHERE m.status = 'active' AND m.payment_status = 'current' AND m.square_subscription_id IS NULL
      AND GREATEST(m.paid_through,
            (SELECT (max(p.paid_on) + interval '1 month' - interval '1 day')::date FROM payments p WHERE p.member_id = m.id)
          ) < ${today}::date`;
  lapsedChecked = today;
}

/** This member's spotlight if it's within the next two weeks. */
export async function mySpotlight(memberId: number): Promise<{ meets_on: string; format: string | null } | null> {
  const rows = await sql<{ meets_on: string; format: string | null }>`
    SELECT mt.meets_on::text AS meets_on, s.format
    FROM spotlights s JOIN meetings mt ON mt.id = s.meeting_id
    WHERE s.member_id = ${memberId} AND NOT mt.cancelled
      AND mt.meets_on BETWEEN ${todayCentral()}::date AND ${todayCentral()}::date + 14 -- shows once it's two weeks out
    ORDER BY mt.meets_on LIMIT 1`;
  return rows[0] ?? null;
}

/** Members a leader has asked to deactivate, waiting on an admin. */
export function deactivationRequests() {
  return sql<{ id: number; name: string; chapter_id: string; requested_by: string | null; requested_at: string }>`
    SELECT m.id, m.name, m.chapter_id, r.name AS requested_by, m.deactivate_requested_at::text AS requested_at
    FROM members m LEFT JOIN members r ON r.id = m.deactivate_requested_by
    WHERE m.deactivate_requested_at IS NOT NULL AND m.status = 'active'
    ORDER BY m.deactivate_requested_at`;
}

/** Existing members a leader asked to add to their chapter, waiting on an admin. */
export function chapterAddRequests() {
  return sql<{ member_id: number; name: string; email: string; chapter_id: string; requested_by: string | null }>`
    SELECT r.member_id, m.name, m.email, r.chapter_id, q.name AS requested_by
    FROM chapter_add_requests r JOIN members m ON m.id = r.member_id LEFT JOIN members q ON q.id = r.requested_by
    ORDER BY r.requested_at`;
}

/** How many approvals are waiting on admins: new accounts, chapter adds, deactivations. */
export async function adminApprovalsWaiting(): Promise<number> {
  const r = await sql<{ n: number }>`
    SELECT ((SELECT count(*) FROM members WHERE status = 'pending')
          + (SELECT count(*) FROM chapter_add_requests)
          + (SELECT count(*) FROM members WHERE deactivate_requested_at IS NOT NULL AND status = 'active'))::int AS n`;
  return r[0]?.n ?? 0;
}

/** Which signed expectation sheets are on file, per member. */
export function memberDocs(ids: number[]) {
  return sql<{ member_id: number; kind: string; uploaded_at: string }>`
    SELECT member_id, kind, uploaded_at::text FROM member_docs WHERE member_id = ANY(${ids})`;
}

/** The posted role description for a seat, if any. */
export async function roleDocId(seat: string | null): Promise<number | null> {
  if (!seat) return null;
  const r = await sql<{ id: number }>`SELECT id FROM materials WHERE slot = 'ref-role' AND title = ${seat} AND chapter_id IS NULL ORDER BY uploaded_at DESC LIMIT 1`;
  return r[0]?.id ?? null;
}

/** E-signatures on file for these members. */
export function memberSignatures(ids: number[]) {
  return sql<{ member_id: number; kind: string; typed_name: string; doc_version: string | null; signed_at: string }>`
    SELECT member_id, kind, typed_name, doc_version, signed_at::text FROM member_signatures WHERE member_id = ANY(${ids})`;
}

/** The current expectations sheets (for reading before signing). */
export function expectationDocs() {
  return sql<{ id: number; slot: string; note: string | null }>`
    SELECT DISTINCT ON (slot) id, slot, note FROM materials WHERE slot IN ('ref-member', 'ref-leadership') AND chapter_id IS NULL
    ORDER BY slot, uploaded_at DESC`;
}

/** The current "How to Prep for Your Spotlight" doc, if posted. */
export async function spotlightDocId(): Promise<number | null> {
  const r = await sql<{ id: number }>`SELECT id FROM materials WHERE slot = 'spotlight-teaser' AND chapter_id IS NULL AND filename <> '__na__' ORDER BY uploaded_at DESC LIMIT 1`;
  return r[0]?.id ?? null;
}

/** The pop-up video running today, if any. */
export async function activePopupVideo(): Promise<{ id: number; title: string; material_id: number } | null> {
  const r = await sql<{ id: number; title: string; material_id: number }>`
    SELECT id, title, material_id FROM popup_videos
    WHERE ${todayCentral()}::date BETWEEN starts_on AND ends_on ORDER BY starts_on DESC, id DESC LIMIT 1`;
  return r[0] ?? null;
}

/** Pop-up videos whose run has ended, newest first. */
export function archivedVideos() {
  return sql<{ id: number; title: string; material_id: number; starts_on: string; ends_on: string }>`
    SELECT id, title, material_id, starts_on::text, ends_on::text FROM popup_videos
    WHERE ends_on < ${todayCentral()}::date ORDER BY ends_on DESC`;
}

/**
 * Weekly meeting docs are deleted from storage 120 days after the end of the month they were for.
 * Standing docs, books, summaries and audio are kept.
 */
export async function purgeOldWeeklyDocs(): Promise<number> {
  const rows = await sql<{ id: number; blob_url: string | null }>`
    DELETE FROM materials
    WHERE slot IN ('cover', 'facilitator', 'welcome', 'intro', 'teachable', 'centerpiece', 'clock', 'close', 'handout')
      AND month IS NOT NULL
      AND (to_date(month, 'FMMonth YYYY') + interval '1 month' + interval '120 days') < now()
    RETURNING id, blob_url`;
  const { del } = await import("@vercel/blob");
  for (const r of rows) if (r.blob_url) await del(r.blob_url).catch(() => {});
  return rows.length;
}

/** A chapter's quarterly leadership meetings in one year (held right after that day's chapter meeting). */
export function leadershipMeetingsInYear(chapterId: string, year: number) {
  return sql<{ id: number; meets_on: string; title: string; note: string | null }>`
    SELECT id, meets_on::text, title, note FROM leadership_meetings
    WHERE chapter_id = ${chapterId} AND NOT cancelled
      AND meets_on >= ${`${year}-01-01`}::date AND meets_on <= ${`${year}-12-31`}::date
    ORDER BY meets_on`;
}

export type FeedPost = { id: number; kind: "win" | "question" | "announcement"; body: string; created_at: string; member_id: number; name: string; business: string | null; photo_url: string | null; parent_id: number | null };

/** A chapter's feed: the newest posts with their replies. */
export async function chapterFeed(chapterId: string, limit = 60) {
  const posts = await sql<FeedPost>`
    SELECT f.id, f.kind, f.body, f.created_at::text, f.member_id, m.name, m.business, m.photo_url, f.parent_id
    FROM feed_posts f JOIN members m ON m.id = f.member_id
    WHERE f.chapter_id = ${chapterId} AND f.parent_id IS NULL
    ORDER BY f.created_at DESC LIMIT ${limit}`;
  const replies = posts.length ? await sql<FeedPost>`
    SELECT f.id, f.kind, f.body, f.created_at::text, f.member_id, m.name, m.business, m.photo_url, f.parent_id
    FROM feed_posts f JOIN members m ON m.id = f.member_id
    WHERE f.parent_id = ANY(${posts.map((p) => p.id)}) ORDER BY f.created_at` : [];
  return posts.map((p) => ({ ...p, replies: replies.filter((r) => r.parent_id === p.id) }));
}

/** New feed posts (and replies) in this chapter since the member last looked, not their own. */
export function unseenFeed(memberId: number, chapterId: string) {
  return sql<FeedPost>`
    SELECT f.id, f.kind, f.body, f.created_at::text, f.member_id, m.name, m.business, m.photo_url, f.parent_id
    FROM feed_posts f JOIN members m ON m.id = f.member_id
    JOIN member_chapters mc ON mc.member_id = ${memberId} AND mc.chapter_id = ${chapterId}
    WHERE f.chapter_id = ${chapterId} AND f.member_id <> ${memberId} AND f.created_at > mc.feed_seen_at
    ORDER BY f.created_at DESC LIMIT 5`;
}

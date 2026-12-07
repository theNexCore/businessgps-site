import type { Metadata } from "next";
import Link from "next/link";
import { requireMember } from "@/lib/members/dal";
import { chapterMeetingsInYear, todayCentral } from "@/lib/members/queries";

export const metadata: Metadata = { title: "Calendar & Training" };

// Monthly meeting schedule (Monday-anchored weeks, 4-4-5 quarterly pattern)
// week1 = ISO date of the Monday that opens week 1 for that month-group
// weeks = number of meeting weeks; skipWeek = week number cancelled for a holiday
type MonthEntry = { month: string; week1: string; weeks: number; skipWeek?: number };

const MONTHS_2026: MonthEntry[] = [
  { month: "December 2026", week1: "2026-11-30", weeks: 3 },              // Nov 30, Dec 7, Dec 14; skip 21+
];

const MONTHS_2027: MonthEntry[] = [
  { month: "January 2027",   week1: "2027-01-04", weeks: 4 },
  { month: "February 2027",  week1: "2027-02-01", weeks: 4 },
  { month: "March 2027",     week1: "2027-03-01", weeks: 5 },
  { month: "April 2027",     week1: "2027-04-05", weeks: 4 },
  { month: "May 2027",       week1: "2027-05-03", weeks: 4 },
  { month: "June 2027",      week1: "2027-05-31", weeks: 5 },
  { month: "July 2027",      week1: "2027-07-05", weeks: 4 },
  { month: "August 2027",    week1: "2027-08-02", weeks: 4 },
  { month: "September 2027", week1: "2027-08-30", weeks: 5 },
  { month: "October 2027",   week1: "2027-10-04", weeks: 4 },
  { month: "November 2027",  week1: "2027-11-01", weeks: 4, skipWeek: 4 },
  { month: "December 2027",  week1: "2027-11-29", weeks: 3 },             // Nov 29, Dec 6, Dec 13; skip 20+
];

const MONTHS_2028: MonthEntry[] = [
  { month: "January 2028",   week1: "2028-01-03", weeks: 4 },
  { month: "February 2028",  week1: "2028-01-31", weeks: 4 },
  { month: "March 2028",     week1: "2028-02-28", weeks: 5 },
  { month: "April 2028",     week1: "2028-04-04", weeks: 4 },
  { month: "May 2028",       week1: "2028-05-02", weeks: 4 },
  { month: "June 2028",      week1: "2028-05-30", weeks: 5 },
  { month: "July 2028",      week1: "2028-07-04", weeks: 4 },
  { month: "August 2028",    week1: "2028-08-01", weeks: 4 },
  { month: "September 2028", week1: "2028-08-29", weeks: 5 },
  { month: "October 2028",   week1: "2028-10-03", weeks: 4 },
  { month: "November 2028",  week1: "2028-10-31", weeks: 4, skipWeek: 4 }, // Thanksgiving = week 4 (Nov 28)
  { month: "December 2028",  week1: "2028-12-05", weeks: 3 },              // Dec 5, 12, 19; skip 26
];

const MONTHS_2029: MonthEntry[] = [
  { month: "January 2029",   week1: "2029-01-07", weeks: 4 },
  { month: "February 2029",  week1: "2029-02-04", weeks: 4 },
  { month: "March 2029",     week1: "2029-03-04", weeks: 5 },
  { month: "April 2029",     week1: "2029-04-07", weeks: 4 },
  { month: "May 2029",       week1: "2029-05-05", weeks: 4 },
  { month: "June 2029",      week1: "2029-06-02", weeks: 5 },
  { month: "July 2029",      week1: "2029-07-07", weeks: 4 },
  { month: "August 2029",    week1: "2029-08-04", weeks: 4 },
  { month: "September 2029", week1: "2029-09-01", weeks: 5 },
  { month: "October 2029",   week1: "2029-10-06", weeks: 4 },
  { month: "November 2029",  week1: "2029-11-03", weeks: 4, skipWeek: 4 }, // Thanksgiving = week 4 (Nov 27)
  { month: "December 2029",  week1: "2029-12-01", weeks: 2 },              // Dec 1, Dec 8; skip 15+
];

const MONTHS_BY_YEAR: Record<string, MonthEntry[]> = {
  "2026": MONTHS_2026,
  "2027": MONTHS_2027,
  "2028": MONTHS_2028,
  "2029": MONTHS_2029,
};

// Week themes
const THEME: Record<number, { label: string; color: string }> = {
  1: { label: "Focus10",          color: "bg-blue/10 text-blue border-blue/20" },
  2: { label: "Principle Lesson", color: "bg-tealink/10 text-tealink border-tealink/20" },
  3: { label: "Spotlights",       color: "bg-redink/10 text-redink border-redink/20" },
  4: { label: "LINK",             color: "bg-navy/10 text-navy border-navy/20" },
  5: { label: "Speed Networking", color: "bg-gold/10 text-navy border-gold/30" },
};

// Focus10 topics — fiscal year Nov–Oct
const FOCUS10: Record<string, string> = {
  // 2026
  "December 2026": "Associations",
  // 2027
  "January 2027": "Tracking", "February 2027": "Purpose", "March 2027": "Well-Being",
  "April 2027": "Check-In", "May 2027": "Presence", "June 2027": "Processes",
  "July 2027": "Consistency", "August 2027": "Voice", "September 2027": "You",
  "October 2027": "Assess, Evolve, Grow", "November 2027": "Protection", "December 2027": "Associations",
  // 2028 (year 2 — same fiscal rotation)
  "January 2028": "Tracking", "February 2028": "Purpose", "March 2028": "Well-Being",
  "April 2028": "Check-In", "May 2028": "Presence", "June 2028": "Processes",
  "July 2028": "Consistency", "August 2028": "Voice", "September 2028": "You",
  "October 2028": "Assess, Evolve, Grow", "November 2028": "Protection", "December 2028": "Associations",
  // 2029 (year 3 — same fiscal rotation)
  "January 2029": "Tracking", "February 2029": "Purpose", "March 2029": "Well-Being",
  "April 2029": "Check-In", "May 2029": "Presence", "June 2029": "Processes",
  "July 2029": "Consistency", "August 2029": "Voice", "September 2029": "You",
  "October 2029": "Assess, Evolve, Grow", "November 2029": "Protection", "December 2029": "Associations",
};

// Week-two principle + book
const WEEK2: Record<string, { principle: string; book: string; author: string }> = {
  // 2026 (year 1 — Dec only)
  "December 2026": { principle: "Sum of the Five",     book: "7 Strategies for Wealth & Happiness", author: "Jim Rohn" },
  // 2027 (year 1)
  "January 2027":   { principle: "What Gets Watched Gets Better",          book: "Measure What Matters",         author: "John Doerr" },
  "February 2027":  { principle: "Go the Extra Mile",                       book: "The Go-Giver",                 author: "Burg & Mann" },
  "March 2027":     { principle: "Decide Early",                             book: "Decisive",                     author: "Chip & Dan Heath" },
  "April 2027":     { principle: "Don't Throw Good After Bad",               book: "Quit",                         author: "Annie Duke" },
  "May 2027":       { principle: "Nobody's Watching as Closely as You Think", book: "The Courage to Be Disliked",  author: "Kishimi & Koga" },
  "June 2027":      { principle: "Close the Right Loops",                    book: "The 80/20 Principle",          author: "Richard Koch" },
  "July 2027":      { principle: "The Penny Principle",                      book: "The Compound Effect",          author: "Darren Hardy" },
  "August 2027":    { principle: "Selling Is Serving",                       book: "To Sell Is Human",             author: "Daniel Pink" },
  "September 2027": { principle: "The Confidence Trap",                      book: "Think Again",                  author: "Adam Grant" },
  "October 2027":   { principle: "Follow Through",                           book: "Grit",                         author: "Angela Duckworth" },
  "November 2027":  { principle: "The Fear of Losing",                       book: "Thinking, Fast and Slow",      author: "Daniel Kahneman" },
  "December 2027":  { principle: "Sum of the Five",                          book: "7 Strategies for Wealth & Happiness", author: "Jim Rohn" },
  // 2028 (year 2)
  "January 2028":   { principle: "Judge the Trend, Not the Week",   book: "Thinking in Bets",              author: "Annie Duke" },
  "February 2028":  { principle: "Begin With the End in Mind",       book: "The Go-Giver",                  author: "Burg & Mann" },
  "March 2028":     { principle: "The Fresh Start",                   book: "How to Change",                 author: "Katy Milkman" },
  "April 2028":     { principle: "Don't Throw Good After Bad",        book: "Quit",                          author: "Annie Duke" },
  "May 2028":       { principle: "Show Up, Again",                    book: "The Courage to Be Disliked",    author: "Kishimi & Koga" },
  "June 2028":      { principle: "Time Expands",                      book: "The 80/20 Principle",           author: "Richard Koch" },
  "July 2028":      { principle: "Stack It",                          book: "Atomic Habits",                 author: "James Clear" },
  "August 2028":    { principle: "Ask a Small Favor",                 book: "To Sell Is Human",              author: "Daniel Pink" },
  "September 2028": { principle: "Rise to It",                        book: "Think Again",                   author: "Adam Grant" },
  "October 2028":   { principle: "I Never Lose",                      book: "Failing Forward",               author: "John Maxwell" },
  "November 2028":  { principle: "The Fear of Losing",                book: "Thinking, Fast and Slow",       author: "Daniel Kahneman" },
  "December 2028":  { principle: "Give First",                        book: "Give and Take",                 author: "Adam Grant" },
  // 2029 (year 3)
  "January 2029":   { principle: "What Gets Watched Gets Better",     book: "Measure What Matters",          author: "John Doerr" },
  "February 2029":  { principle: "Go the Extra Mile",                  book: "The Go-Giver",                  author: "Burg & Mann" },
  "March 2029":     { principle: "Decide Early",                        book: "Decisive",                      author: "Chip & Dan Heath" },
  "April 2029":     { principle: "Don't Throw Good After Bad",          book: "Quit",                          author: "Annie Duke" },
  "May 2029":       { principle: "Nobody's Watching as Closely as You Think", book: "The Courage to Be Disliked", author: "Kishimi & Koga" },
  "June 2029":      { principle: "Close the Right Loops",               book: "The 80/20 Principle",           author: "Richard Koch" },
  "July 2029":      { principle: "The Penny Principle",                 book: "The Compound Effect",           author: "Darren Hardy" },
  "August 2029":    { principle: "Selling Is Serving",                  book: "To Sell Is Human",              author: "Daniel Pink" },
  "September 2029": { principle: "The Confidence Trap",                 book: "Think Again",                   author: "Adam Grant" },
  "October 2029":   { principle: "Follow Through",                      book: "Grit",                          author: "Angela Duckworth" },
  "November 2029":  { principle: "The Fear of Losing",                  book: "Thinking, Fast and Slow",       author: "Daniel Kahneman" },
  "December 2029":  { principle: "Sum of the Five",                     book: "7 Strategies for Wealth & Happiness", author: "Jim Rohn" },
};

// LINK letter per month (L Nov/Mar/Jul, I Dec/Apr/Aug, N Jan/May/Sep, K Feb/Jun/Oct)
const LINK_LETTER: Record<string, string> = {
  "December 2026": "I",
  "January 2027": "N", "February 2027": "K", "March 2027": "L",
  "April 2027": "I", "May 2027": "N", "June 2027": "K",
  "July 2027": "L", "August 2027": "I", "September 2027": "N",
  "October 2027": "K", "November 2027": "L", "December 2027": "I",
  "January 2028": "N", "February 2028": "K", "March 2028": "L",
  "April 2028": "I", "May 2028": "N", "June 2028": "K",
  "July 2028": "L", "August 2028": "I", "September 2028": "N",
  "October 2028": "K", "November 2028": "L", "December 2028": "I",
  "January 2029": "N", "February 2029": "K", "March 2029": "L",
  "April 2029": "I", "May 2029": "N", "June 2029": "K",
  "July 2029": "L", "August 2029": "I", "September 2029": "N",
  "October 2029": "K", "November 2029": "L", "December 2029": "I",
};

function addDays(date: string, days: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function fmtDate(iso: string): string {
  const d = new Date(iso + "T12:00:00Z");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function weekDetail(month: string, weekNum: number): string {
  if (weekNum === 1) return `Focus10 · ${FOCUS10[month] ?? ""}`;
  if (weekNum === 2) return WEEK2[month]?.principle ?? "Principle Lesson";
  if (weekNum === 3) return "Spotlights";
  if (weekNum === 4) return `LINK · ${LINK_LETTER[month] ?? ""}`;
  if (weekNum === 5) return "Speed Networking";
  return "";
}

function weekBook(month: string, weekNum: number): string | null {
  if (weekNum === 2) {
    const w = WEEK2[month];
    return w ? `${w.book} — ${w.author}` : null;
  }
  return null;
}

const YEARS = ["2026", "2027", "2028", "2029"] as const;
type Year = (typeof YEARS)[number];

function fmtFull(iso: string): string {
  const d = new Date(iso + "T12:00:00Z");
  return d.toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric", timeZone: "UTC" });
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ y?: string }> }) {
  const me = await requireMember();
  const { y } = await searchParams;
  const today = todayCentral();
  const currentYear = today.slice(0, 4);
  const year: Year = YEARS.includes(y as Year) ? (y as Year) : (YEARS.includes(currentYear as Year) ? currentYear as Year : "2027");

  const months = MONTHS_BY_YEAR[year] ?? [];
  const chapterMeetings = await chapterMeetingsInYear(me.chapter_id, Number(year));

  // Group chapter meetings by month label
  const meetingsByMonth = new Map<string, typeof chapterMeetings>();
  for (const m of chapterMeetings) {
    const d = new Date(m.meets_on + "T12:00:00Z");
    const label = d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    const list = meetingsByMonth.get(label) ?? [];
    list.push(m);
    meetingsByMonth.set(label, list);
  }

  return (
    <div className="pb-16">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-navy/50">Member Calendar</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-navy">Calendar &amp; Training</h1>
        <p className="mt-2 text-navy/60">Every chapter meets on the same week pattern. Your chapter&rsquo;s day determines the exact date.</p>
      </div>

      {/* Year tabs */}
      <div className="mb-8 flex gap-2">
        {YEARS.map((yr) => (
          <Link key={yr} href={`/members/calendar?y=${yr}`}
            className={`rounded-full px-5 py-2 text-sm font-bold transition-colors ${yr === year ? "bg-navy text-white" : "bg-white text-navy hover:bg-faint border border-faint"}`}>
            {yr}
          </Link>
        ))}
      </div>

      {/* Training pattern */}
      <h2 className="mb-4 text-lg font-extrabold text-navy">Week pattern · {year}</h2>

      {/* Legend */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[1,2,3,4,5].map((w) => (
          <span key={w} className={`rounded-full border px-3 py-1 text-xs font-bold ${THEME[w].color}`}>
            Week {w} · {THEME[w].label}
          </span>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {months.map(({ month, week1, weeks, skipWeek }) => (
          <div key={month} className="rounded-2xl border border-faint bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-baseline justify-between">
              <h3 className="text-base font-extrabold text-navy">{month}</h3>
              <span className="text-xs font-semibold text-navy/40">{weeks} week{weeks !== 1 ? "s" : ""}</span>
            </div>
            <ul className="space-y-2">
              {Array.from({ length: weeks }, (_, i) => i + 1).map((w) => {
                const skipped = skipWeek === w;
                const weekDate = addDays(week1, (w - 1) * 7);
                return (
                  <li key={w} className={`flex items-start gap-3 rounded-xl border px-3 py-2 ${skipped ? "opacity-40" : ""} ${THEME[w]?.color ?? ""}`}>
                    <span className="mt-0.5 text-xs font-bold opacity-60">W{w}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold leading-snug">{weekDetail(month, w)}</p>
                      {weekBook(month, w) && (
                        <p className="mt-0.5 text-xs opacity-70"><span className="font-semibold not-italic">Recommended Reading:</span> <span className="italic">{weekBook(month, w)}</span></p>
                      )}
                      <p className="mt-0.5 text-xs opacity-50">Week of {fmtDate(weekDate)}{skipped ? " · optional" : ""}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-8 text-xs text-navy/40">Holiday weeks (Thanksgiving, Christmas, New Year&rsquo;s) are optional — chapters may meet with provided curriculum.</p>

      {/* My Chapter Calendar */}
      <div className="mt-12">
        <h2 className="mb-1 text-lg font-extrabold text-navy">My chapter calendar · {year}</h2>
        <p className="mb-6 text-sm text-navy/60">Your chapter&rsquo;s actual meeting dates, pulled live from the schedule.</p>

        {chapterMeetings.length === 0 ? (
          <div className="rounded-2xl border border-faint bg-white p-6 text-navy/60">
            No meetings on the schedule yet for {year}.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...meetingsByMonth.entries()].map(([monthLabel, mtgs]) => (
              <div key={monthLabel} className="rounded-2xl border border-faint bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-base font-extrabold text-navy">{monthLabel}</h3>
                <ul className="space-y-3">
                  {mtgs.map((m) => (
                    <li key={m.id} className={`rounded-xl border px-3 py-2 ${m.event_type === "Special Event" || m.event_type === "Social Event" || m.event_type === "Member Event" ? "border-gold/30 bg-gold/5" : "border-faint bg-wash/40"}`}>
                      <p className="text-xs font-bold text-navy">{fmtFull(m.meets_on)}</p>
                      <p className="mt-0.5 text-xs font-semibold text-navy/80">{m.title}</p>
                      {m.event_type && m.event_type !== "Regular Meeting" && (
                        <p className="mt-0.5 text-xs font-bold text-gold-dark">{m.event_type}</p>
                      )}
                      {m.location && <p className="mt-0.5 text-xs text-navy/50">{m.location}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-10 rounded-2xl border border-faint bg-white p-6">
        <p className="font-extrabold text-navy">Have an event your chapter should know about?</p>
        <p className="mt-1 text-sm text-navy/60">Submit it for leadership review — if approved, it goes live on your chapter&rsquo;s calendar.</p>
        <Link href="/members/events/new" className="mt-4 inline-block rounded-full bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-blue">
          Submit an event →
        </Link>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { requireMember } from "@/lib/members/dal";
import { chapterMeetingsInYear, todayCentral } from "@/lib/members/queries";

export const metadata: Metadata = { title: "Calendar & Training" };

// Monthly meeting schedule (Monday-anchored weeks, 4- or 5-week monthly pattern)
// week1 = ISO date of the Monday that opens week 1 for that month-group
// weeks = number of meeting weeks; skipWeek = week number cancelled for a holiday
type MonthEntry = { month: string; week1: string; weeks: number; skipWeek?: number; optionalFrom?: number };

const MONTHS_2026: MonthEntry[] = [
  { month: "December 2026", week1: "2026-11-30", weeks: 3 },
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
  { month: "December 2027",  week1: "2027-11-29", weeks: 5, optionalFrom: 4 }, // Wks 4+5 optional (holiday)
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
  { month: "December 2028",  week1: "2028-12-03", weeks: 5, optionalFrom: 4 }, // Wks 4+5 optional (holiday)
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
  { month: "December 2029",  week1: "2029-12-01", weeks: 5, optionalFrom: 4 }, // Wks 4+5 optional (holiday)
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
  2: { label: "Book & Principle", color: "bg-tealink/10 text-tealink border-tealink/20" },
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

// Week-two principle + book — sourced from Books tab and The Principles tab in the sheet
const WEEK2: Record<string, { principle: string; book: string; author: string }> = {
  // 2026 (Dec only)
  "December 2026": { principle: "The Sum of the Five",      book: "7 Strategies for Wealth & Happiness", author: "Jim Rohn" },
  // 2027
  "January 2027":   { principle: "Ikigai",                                book: "The Go-Giver",                              author: "Bob Burg & John David Mann" },
  "February 2027":  { principle: "Johari Window",                         book: "Quit",                                      author: "Annie Duke" },
  "March 2027":     { principle: "The Hawthorne Effect",                  book: "Measure What Matters",                      author: "John Doerr" },
  "April 2027":     { principle: "Blue Zones",                            book: "Decisive",                                  author: "Chip Heath & Dan Heath" },
  "May 2027":       { principle: "Kaizen",                                book: "The Compound Effect",                       author: "Darren Hardy" },
  "June 2027":      { principle: "Growth Mindset",                        book: "Think Again",                               author: "Adam Grant" },
  "July 2027":      { principle: "PDCA (Plan-Do-Check-Act)",              book: "The 80/20 Principle",                       author: "Richard Koch" },
  "August 2027":    { principle: "Mindfulness",                          book: "The Courage to Be Disliked",                author: "Ichiro Kishimi & Fumitake Koga" },
  "September 2027": { principle: "Aristotle's Rhetoric (Ethos, Pathos, Logos)", book: "To Sell Is Human",                          author: "Daniel Pink" },
  "October 2027":   { principle: "Maslow's Hierarchy of Needs",           book: "Grit",                                      author: "Angela Duckworth" },
  "November 2027":  { principle: "Prospect Theory",                       book: "Thinking, Fast and Slow",                   author: "Daniel Kahneman" },
  "December 2027":  { principle: "Dunbar's Number",                       book: "Never Eat Alone",                           author: "Keith Ferrazzi" },
  // 2028
  "January 2028":   { principle: "Logotherapy (Viktor Frankl)",           book: "Start with Why",                            author: "Simon Sinek" },
  "February 2028":  { principle: "Dunning-Kruger Effect",                 book: "The Success Principles",                    author: "Jack Canfield" },
  "March 2028":     { principle: "Goodhart's Law",                        book: "The 4 Disciplines of Execution",            author: "Chris McChesney & Sean Covey" },
  "April 2028":     { principle: "PERMA Model (Martin Seligman)",         book: "The Top Five Regrets of the Dying",         author: "Bronnie Ware" },
  "May 2028":       { principle: "The 21-Day Habit Myth (Debunked)",      book: "Make Your Bed",                             author: "Admiral William H. McRaven" },
  "June 2028":      { principle: "Kolb's Experiential Learning Cycle",    book: "Who Moved My Cheese?",                      author: "Spencer Johnson" },
  "July 2028":      { principle: "Theory of Constraints",                 book: "Eat That Frog!",                            author: "Brian Tracy" },
  "August 2028":    { principle: "Flow State (Mihaly Csikszentmihalyi)",  book: "The Power of Now",                          author: "Eckhart Tolle" },
  "September 2028": { principle: "Active Listening (Carl Rogers)",        book: "Sell or Be Sold",                           author: "Grant Cardone" },
  "October 2028":   { principle: "Vygotsky's Zone of Proximal Development", book: "Outliers",                                author: "Malcolm Gladwell" },
  "November 2028":  { principle: "Taleb's Barbell Strategy",              book: "Never Split the Difference",                author: "Chris Voss" },
  "December 2028":  { principle: "Metcalfe's Law",                        book: "Winning with People",                       author: "John C. Maxwell" },
  // 2029
  "January 2029":   { principle: "Stoic Telos (Living by Your Highest Aim)", book: "Man's Search for Meaning",                  author: "Viktor Frankl" },
  "February 2029":  { principle: "Unfu*k Yourself",                       book: "Unfu*k Yourself",                           author: "Gary John Bishop" },
  "March 2029":     { principle: "The Balanced Scorecard",                book: "The Checklist Manifesto",                   author: "Atul Gawande" },
  "April 2029":     { principle: "Harvard Study of Adult Development",    book: "Why We Sleep",                              author: "Matthew Walker" },
  "May 2029":       { principle: "Seinfeld's Don't Break the Chain",      book: "Atomic Habits",                             author: "James Clear" },
  "June 2029":      { principle: "The Lindy Effect",                      book: "What Got You Here Won't Get You There",     author: "Marshall Goldsmith" },
  "July 2029":      { principle: "Toyota Production System (TPS)",        book: "The E-Myth Revisited",                      author: "Michael E. Gerber" },
  "August 2029":    { principle: "Stoic Prosoche",                        book: "Deep Work",                                 author: "Cal Newport" },
  "September 2029": { principle: "The Pyramid Principle",                 book: "Go for No!",                                author: "Andrea Waltz & Richard Fenton" },
  "October 2029":   { principle: "Deliberate Practice (Anders Ericsson)", book: "The 7 Habits of Highly Effective People",  author: "Stephen R. Covey" },
  "November 2029":  { principle: "The Pre-Mortem (Gary Klein)",           book: "Antifragile",                               author: "Nassim Nicholas Taleb" },
  "December 2029":  { principle: "Strength of Weak Ties",                 book: "Endless Referrals",                         author: "Bob Burg" },
};

// LINK letter + lesson subject per month
const LINK_DATA: Record<string, { letter: string; subject: string }> = {
  "December 2026": { letter: "I", subject: "Investing your time and ideas in someone right there in the moment" },
  // 2027
  "January 2027":   { letter: "N", subject: "Ways to nurture professional relationships" },
  "February 2027":  { letter: "K", subject: "Ways to inspire and support others professionally and personally" },
  "March 2027":     { letter: "L", subject: "Active listening — what it is and why most people aren't doing it" },
  "April 2027":     { letter: "I", subject: "Investing your time and ideas in someone right there in the moment" },
  "May 2027":       { letter: "N", subject: "How to stay consistently present in someone's professional life" },
  "June 2027":      { letter: "K", subject: "Re-connecting with someone you've lost touch with" },
  "July 2027":      { letter: "L", subject: "Listening for what's underneath — what people mean vs. what they say" },
  "August 2027":    { letter: "I", subject: "The science of full presence" },
  "September 2027": { letter: "N", subject: "Small consistent actions compound into deep professional loyalty" },
  "October 2027":   { letter: "K", subject: "Gratitude as a Kindle tool" },
  "November 2027":  { letter: "L", subject: "Listening under pressure — staying present when you disagree" },
  "December 2027":  { letter: "I", subject: "Closing the year with intention — investing in people before January resets" },
  // 2028
  "January 2028":   { letter: "N", subject: "Consistency vs. intensity — why showing up regularly beats showing up big" },
  "February 2028":  { letter: "K", subject: "Second and third-degree Kindle — how re-connecting sparks a network effect" },
  "March 2028":     { letter: "L", subject: "Mirroring and matching — the neuroscience of how reflecting someone builds rapport" },
  "April 2028":     { letter: "I", subject: "Investing early — why how you show up in the first few conversations matters" },
  "May 2028":       { letter: "N", subject: "Accountability as nurture — checking in on someone's goals shows you care" },
  "June 2028":      { letter: "K", subject: "Timing your re-connection — when people are most receptive and why" },
  "July 2028":      { letter: "L", subject: "Listening for the ask underneath the ask — what people really need" },
  "August 2028":    { letter: "I", subject: "Investing in someone's confidence — a well-placed word of belief can change their trajectory" },
  "September 2028": { letter: "N", subject: "Sustainable nurture — supporting others without over-extending yourself" },
  "October 2028":   { letter: "K", subject: "Low-tech Kindle — why analog follow-up outperforms digital" },
  "November 2028":  { letter: "L", subject: "Listening across difference — staying curious when someone's experience differs from yours" },
  "December 2028":  { letter: "I", subject: "Year-end investment audit — who invested in you, and who did you invest in?" },
  // 2029
  "January 2029":   { letter: "N", subject: "The science of belonging — people stay in a network because of how it makes them feel" },
  "February 2029":  { letter: "K", subject: "Kindle as legacy — consistent follow-up over years creates your strongest advocates" },
  "March 2029":     { letter: "L", subject: "Silence as a listening tool — why pausing before you respond makes people feel heard" },
  "April 2029":     { letter: "I", subject: "Investing in someone's vision — asking about the big picture deepens a relationship" },
  "May 2029":       { letter: "N", subject: "The ripple effect — nurturing one person well influences how they treat everyone around them" },
  "June 2029":      { letter: "K", subject: "Building a Kindle system — making re-connection a habit, not a reaction" },
  "July 2029":      { letter: "L", subject: "Listening to build trust — why people share more with those who listen well" },
  "August 2029":    { letter: "I", subject: "The gift of a question — asking the right question is one of the highest forms of investment" },
  "September 2029": { letter: "N", subject: "Nurturing through transitions — staying connected when someone's business or life is changing" },
  "October 2029":   { letter: "K", subject: "The comeback Kindle — reconnecting with someone you've lost touch with" },
  "November 2029":  { letter: "L", subject: "Listening as leadership — why the most influential people in a room often talk least" },
  "December 2029":  { letter: "I", subject: "Three-year investment review — who are the three people you've invested in most?" },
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
  if (weekNum === 2) return WEEK2[month]?.principle ?? "Book & Principle";
  if (weekNum === 3) return "Spotlights";
  if (weekNum === 4) {
    const link = LINK_DATA[month];
    return link ? `LINK · ${link.letter} — ${link.subject}` : "LINK";
  }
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
        {months.map(({ month, week1, weeks, skipWeek, optionalFrom }) => (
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
                  <li key={w} className={`flex items-start gap-3 rounded-xl border px-3 py-2 ${skipped || (optionalFrom && w >= optionalFrom) ? "opacity-50" : ""} ${THEME[w]?.color ?? ""}`}>
                    <span className="mt-0.5 text-xs font-bold opacity-60">W{w}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold leading-snug">{weekDetail(month, w)}</p>
                      {weekBook(month, w) && (
                        <p className="mt-0.5 text-xs opacity-70"><span className="font-semibold not-italic">Recommended Reading:</span> <span className="italic">{weekBook(month, w)}</span></p>
                      )}
                      <p className="mt-0.5 text-xs opacity-50">Week of {fmtDate(weekDate)}{skipped || (optionalFrom && w >= optionalFrom) ? " · optional" : ""}</p>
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
                    <li key={m.id} className={`rounded-xl border px-3 py-2 ${m.event_type === "Annual Workshop" ? "border-navy bg-navy/5" : m.event_type === "Special Event" || m.event_type === "Periodic Social Event" || m.event_type === "Member Event" ? "border-gold/30 bg-gold/5" : "border-faint bg-wash/40"}`}>
                      <p className="text-xs font-bold text-navy">{fmtFull(m.meets_on)}</p>
                      <p className="mt-0.5 text-xs font-semibold text-slate">{m.title}</p>
                      {m.event_type && m.event_type !== "Regular Meeting" && (
                        <p className={`mt-0.5 text-xs font-bold ${m.event_type === "Annual Workshop" ? "text-navy" : "text-gold-dark"}`}>{m.event_type}</p>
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

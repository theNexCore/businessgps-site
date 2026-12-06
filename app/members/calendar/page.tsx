import type { Metadata } from "next";
import Link from "next/link";
import { requireMember } from "@/lib/members/dal";

export const metadata: Metadata = { title: "Calendar & Training" };

// 2027 monthly meeting schedule (Monday-anchored weeks, 4-4-5 quarterly pattern)
// week1Start = ISO date string of the Monday that opens week 1 for that month
// weeks = number of meeting weeks that month
type MonthEntry = { month: string; week1: string; weeks: number; skipWeek?: number };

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
  { month: "December 2027",  week1: "2027-11-29", weeks: 2 },
];

// Week themes
const THEME: Record<number, { label: string; color: string }> = {
  1: { label: "Focus10",          color: "bg-blue/10 text-blue border-blue/20" },
  2: { label: "Book & Principle", color: "bg-tealink/10 text-tealink border-tealink/20" },
  3: { label: "Spotlights",       color: "bg-redink/10 text-redink border-redink/20" },
  4: { label: "LINK",             color: "bg-navy/10 text-navy border-navy/20" },
  5: { label: "Speed Networking", color: "bg-gold/10 text-navy border-gold/30" },
};

// Focus10 month topics (fiscal year Nov–Oct, so Jan = Tracking)
const FOCUS10: Record<string, string> = {
  "January 2027":   "Tracking",
  "February 2027":  "Purpose",
  "March 2027":     "Well-Being",
  "April 2027":     "Check-In",
  "May 2027":       "Presence",
  "June 2027":      "Processes",
  "July 2027":      "Consistency",
  "August 2027":    "Voice",
  "September 2027": "You",
  "October 2027":   "Assess, Evolve, Grow",
  "November 2027":  "Protection",
  "December 2027":  "Associations",
};

// Week-two: principle name + book (year 1)
const WEEK2: Record<string, { principle: string; book: string; author: string }> = {
  "January 2027":   { principle: "What Gets Watched Gets Better", book: "Measure What Matters",         author: "John Doerr" },
  "February 2027":  { principle: "Go the Extra Mile",             book: "The Go-Giver",                 author: "Burg & Mann" },
  "March 2027":     { principle: "Decide Early",                   book: "Decisive",                     author: "Chip & Dan Heath" },
  "April 2027":     { principle: "Don't Throw Good After Bad",     book: "Quit",                         author: "Annie Duke" },
  "May 2027":       { principle: "Nobody's Watching as Closely as You Think", book: "The Courage to Be Disliked", author: "Kishimi & Koga" },
  "June 2027":      { principle: "Close the Right Loops",          book: "The 80/20 Principle",          author: "Richard Koch" },
  "July 2027":      { principle: "The Penny Principle",            book: "The Compound Effect",          author: "Darren Hardy" },
  "August 2027":    { principle: "Selling Is Serving",             book: "To Sell Is Human",             author: "Daniel Pink" },
  "September 2027": { principle: "The Confidence Trap",            book: "Think Again",                  author: "Adam Grant" },
  "October 2027":   { principle: "Follow Through",                 book: "Grit",                         author: "Angela Duckworth" },
  "November 2027":  { principle: "The Fear of Losing",             book: "Thinking, Fast and Slow",      author: "Daniel Kahneman" },
  "December 2027":  { principle: "Sum of the Five",                book: "7 Strategies for Wealth & Happiness", author: "Jim Rohn" },
};

// LINK letter per month (L Nov/Mar/Jul, I Dec/Apr/Aug, N Jan/May/Sep, K Feb/Jun/Oct)
const LINK_LETTER: Record<string, string> = {
  "January 2027": "N", "February 2027": "K", "March 2027": "L",
  "April 2027": "I", "May 2027": "N", "June 2027": "K",
  "July 2027": "L", "August 2027": "I", "September 2027": "N",
  "October 2027": "K", "November 2027": "L", "December 2027": "I",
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
  if (weekNum === 2) return WEEK2[month]?.principle ?? "Principle";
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

export default async function CalendarPage() {
  await requireMember();

  return (
    <div className="pb-16">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-navy/50">Member Calendar</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-navy">Calendar &amp; Training · 2027</h1>
        <p className="mt-2 text-navy/60">Every chapter meets on the same week pattern. Your chapter&rsquo;s meeting day determines the exact date.</p>
      </div>

      {/* Legend */}
      <div className="mb-8 flex flex-wrap gap-2">
        {[1,2,3,4,5].map((w) => (
          <span key={w} className={`rounded-full border px-3 py-1 text-xs font-bold ${THEME[w].color}`}>
            Week {w} · {THEME[w].label}
          </span>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {MONTHS_2027.map(({ month, week1, weeks, skipWeek }) => (
          <div key={month} className="rounded-2xl border border-faint bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-base font-extrabold text-navy">{month}</h2>
              <span className="text-xs font-semibold text-navy/40">{weeks} meeting week{weeks !== 1 ? "s" : ""}</span>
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
                        <p className="mt-0.5 text-xs italic opacity-70">{weekBook(month, w)}</p>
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

      <p className="mt-10 text-xs text-navy/40">Holiday weeks (Thanksgiving, Christmas, New Year&rsquo;s) are optional — chapters may meet with provided curriculum.</p>

      <div className="mt-8 rounded-2xl border border-faint bg-white p-6">
        <p className="font-extrabold text-navy">Have an event your chapter should know about?</p>
        <p className="mt-1 text-sm text-navy/60">Submit it for leadership review — if approved, it goes live on your chapter&rsquo;s calendar.</p>
        <Link href="/members/events/new" className="mt-4 inline-block rounded-full bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-blue">
          Submit an event →
        </Link>
      </div>
    </div>
  );
}

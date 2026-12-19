import type { Metadata } from "next";
import Link from "next/link";
import { requireMember } from "@/lib/members/dal";
import { chapterMeetingsInYear, todayCentral } from "@/lib/members/queries";
import { chapterWeekday, isOptionalWeek, monthPlan, slotsForYear } from "@/lib/members/curriculum";

export const metadata: Metadata = { title: "Calendar & Training" };

// Week themes
const THEME: Record<number, { label: string; color: string }> = {
  1: { label: "Focus10",          color: "bg-blue/10 text-blue border-blue/20" },
  2: { label: "Principle Lesson", color: "bg-tealink/10 text-tealink border-tealink/20" },
  3: { label: "Spotlights",       color: "bg-redink/10 text-redink border-redink/20" },
  4: { label: "LINK",             color: "bg-navy/10 text-navy border-navy/20" },
  5: { label: "Speed Networking", color: "bg-gold/10 text-navy border-gold/30" },
};

function weekDetail(month: string, w: number): string {
  const p = monthPlan(month);
  if (!p) return THEME[w]?.label ?? "";
  switch (w) {
    case 1: return `Focus10 · ${p.focus10}${p.focus ? `: ${p.focus}` : ""}`;
    case 2: return `Principle${p.principle ? ` · ${p.principle}` : ""}`;
    case 3: return "Spotlights";
    case 4: return `LINK · ${p.link}${p.linkSubject ? `: ${p.linkSubject}` : ""}`;
    default: return "Speed Networking";
  }
}

function weekBook(month: string, w: number): string | null {
  const p = monthPlan(month);
  return w === 2 && p?.book ? `${p.book}${p.author ? ` by ${p.author}` : ""}` : null;
}

function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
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

  const weekday = chapterWeekday(me.chapter_id) ?? 4;
  const [chapterMeetings, spill] = await Promise.all([
    chapterMeetingsInYear(me.chapter_id, Number(year)),
    chapterMeetingsInYear(me.chapter_id, Number(year) - 1), // late-November dates can belong to December
  ]);
  const rowsByDate = new Map([...spill, ...chapterMeetings].map((m) => [String(m.meets_on).slice(0, 10), m]));
  const plan = new Map<string, { date: string; week: number; cancelled: boolean }[]>();
  for (const s of slotsForYear(Number(year), weekday)) {
    if (s.date < "2026-12-01" || !monthPlan(s.month)) continue;
    const row = rowsByDate.get(s.date);
    const list = plan.get(s.month) ?? [];
    list.push({ date: s.date, week: row?.week ?? s.week, cancelled: !!row?.cancelled });
    plan.set(s.month, list);
  }
  if (year === "2026") {
    // December 2026 ran its own launch order; show it as scheduled.
    plan.set("2026-12", [...rowsByDate.values()].filter((m) => String(m.meets_on).slice(0, 7) === "2026-12" && !m.title.startsWith("No meeting"))
      .map((m) => ({ date: String(m.meets_on).slice(0, 10), week: m.week ?? 1, cancelled: m.cancelled })));
  }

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
        {[...plan.entries()].map(([month, slots]) => (
          <div key={month} className="rounded-2xl border border-faint bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-baseline justify-between">
              <h3 className="text-base font-extrabold text-navy">{monthLabel(month)}</h3>
              <span className="text-xs font-semibold text-navy/40">{slots.length} week{slots.length !== 1 ? "s" : ""}</span>
            </div>
            <ul className="space-y-2">
              {slots.map(({ date, week: w, cancelled }) => {
                const optional = isOptionalWeek(month, w);
                return (
                  <li key={date} className={`flex items-start gap-3 rounded-xl border px-3 py-2 ${cancelled || optional ? "opacity-50" : ""} ${THEME[w]?.color ?? ""}`}>
                    <span className="mt-0.5 text-xs font-bold opacity-60">W{w}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold leading-snug">{weekDetail(month, w)}</p>
                      {weekBook(month, w) && (
                        <p className="mt-0.5 text-xs opacity-70"><span className="font-semibold not-italic">Recommended Reading:</span> <span className="italic">{weekBook(month, w)}</span></p>
                      )}
                      <p className="mt-0.5 text-xs opacity-50">{fmtFull(date)}{cancelled ? " · no meeting" : optional ? " · optional" : ""}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-8 text-xs text-navy/40">Four optional weeks each year: July week 1, November week 4, and December weeks 4 and 5. Each chapter decides whether to meet, using the provided curriculum.</p>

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

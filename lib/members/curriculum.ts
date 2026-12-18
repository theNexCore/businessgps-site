import { chapters } from "@/data/chapters";

import months from "@/data/curriculum.json";

/**
 * Month-by-month curriculum, copied from the Google Sheet
 * "*** BusinessGPS — 3-Year Curriculum Week by Week" (2027–2029 Annual Overview tabs).
 */
type MonthPlan = { focus10: string; focus: string; principle: string; link: string; linkSubject: string };
const PLAN = months as Record<string, MonthPlan>;

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** The chapter's meeting weekday (0 = Sunday), from data/chapters.ts. */
export function chapterWeekday(chapterId: string): number | null {
  const day = chapters.find((c) => c.id === chapterId)?.day.toLowerCase() ?? "";
  const i = DAYS.findIndex((d) => day.startsWith(d));
  return i < 0 ? null : i;
}

const toKey = (d: Date) => d.toISOString().slice(0, 10);
const fromKey = (k: string) => new Date(`${k}T00:00:00Z`);

/** The chapter's meeting date in the Monday–Sunday week containing `today`, plus `weeksAhead` weeks. */
export function meetingDateInWeek(today: string, weekday: number, weeksAhead = 0): string {
  const d = fromKey(today);
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + weeksAhead * 7);
  const out = new Date(monday);
  out.setUTCDate(monday.getUTCDate() + ((weekday + 6) % 7));
  return toKey(out);
}

/** Week of the month: count of this weekday's non-cancelled meetings in the month, up to and including `date`. */
export function weekOfMonth(date: string, weekday: number, cancelled: Set<string>): number {
  const d = fromKey(date);
  let n = 0;
  for (let day = 1; day <= d.getUTCDate(); day++) {
    const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), day));
    if (x.getUTCDay() === weekday && !cancelled.has(toKey(x))) n++;
  }
  return n;
}

/** The curriculum topic (title + one-line detail) for a meeting date and week number. */
export function curriculumTopic(date: string, week: number): { title: string; detail: string } {
  const p = PLAN[date.slice(0, 7)];
  switch (week) {
    case 1: return p ? { title: `Focus10 · ${p.focus10}`, detail: p.focus } : { title: "Focus10", detail: "" };
    case 2: return { title: "Principle", detail: p?.principle ?? "" };
    case 3: return { title: "Spotlights", detail: "" };
    case 4: return p ? { title: `LINK · ${p.link}`, detail: p.linkSubject } : { title: "LINK", detail: "" };
    default: return { title: "Speed Networking", detail: "" };
  }
}

/** Next meeting date (on or after `from`) that isn't cancelled. */
export function nextHeldDate(from: string, weekday: number, cancelled: Set<string>): string {
  const d = fromKey(from);
  d.setUTCDate(d.getUTCDate() + ((weekday - d.getUTCDay() + 7) % 7));
  while (cancelled.has(toKey(d))) d.setUTCDate(d.getUTCDate() + 7);
  return toKey(d);
}

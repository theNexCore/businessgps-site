import { chapters } from "@/data/chapters";

/** Focus10 topic for each month (fiscal year Nov–Oct). Index = JS month (0 = Jan). */
const FOCUS10 = [
  "Tracking", "Purpose", "Well-Being", "Check-In", "Presence", "Processes",
  "Consistency", "Voice", "You", "Assess, Evolve, Grow", "Protection", "Associations",
];

/** LINK letter for each month: L Nov/Mar/Jul, I Dec/Apr/Aug, N Jan/May/Sep, K Feb/Jun/Oct. */
const LINK = [
  "Nurture", "Kindle", "Listen", "Invest", "Nurture", "Kindle",
  "Listen", "Invest", "Nurture", "Kindle", "Listen", "Invest",
];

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

/** The curriculum topic for a meeting date and week number. */
export function curriculumTopic(date: string, week: number): string {
  const m = fromKey(date).getUTCMonth();
  switch (week) {
    case 1: return `Focus10 · ${FOCUS10[m]}`;
    case 2: return "Book & Principle";
    case 3: return "Spotlights";
    case 4: return `LINK · ${LINK[m]}`;
    default: return "Speed Networking";
  }
}

/** Next meeting date (on or after `from`) that isn't cancelled. */
export function nextHeldDate(from: string, weekday: number, cancelled: Set<string>): string {
  const d = fromKey(from);
  d.setUTCDate(d.getUTCDate() + ((weekday - d.getUTCDay() + 7) % 7));
  while (cancelled.has(toKey(d))) d.setUTCDate(d.getUTCDate() + 7);
  return toKey(d);
}

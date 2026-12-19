import { chapters } from "@/data/chapters";

import months from "@/data/curriculum.json";

/**
 * Month-by-month curriculum, copied from the Google Sheet
 * "*** BusinessGPS — 3-Year Curriculum Week by Week" (2027–2029 Annual Overview tabs).
 */
export type MonthPlan = { focus10: string; focus: string; principle: string; link: string; linkSubject: string; book?: string; author?: string };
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

function anchor(year: number, weekday: number): Date {
  const d = new Date(Date.UTC(year, 0, 1));
  d.setUTCDate(1 + ((weekday - d.getUTCDay() + 7) % 7));
  return d;
}

/**
 * Where a meeting date falls in the 4-4-5 plan. The year starts at the chapter's first
 * meeting day in January; each quarter is 13 meeting slots (4, 4, 5), and skipped
 * holidays still use their slot. So a late-November date can be December week 1,
 * and December always has five slots (weeks 4 and 5 are up to the chapter).
 */
export function planSlot(date: string, weekday: number): { month: string; week: number } {
  const d = fromKey(date);
  let y = d.getUTCFullYear();
  if (d < anchor(y, weekday)) y--;
  const idx = Math.round((d.getTime() - anchor(y, weekday).getTime()) / (7 * 864e5));
  const q = Math.min(3, Math.floor(idx / 13));
  const r = idx - q * 13;
  const m = r < 4 ? 0 : r < 8 ? 1 : 2;
  const week = Math.min(5, r < 4 ? r + 1 : r < 8 ? r - 3 : r - 7);
  return { month: `${y}-${String(q * 3 + m + 1).padStart(2, "0")}`, week };
}

/** The curriculum topic (title + one-line detail) for a meeting date and week number. */
export function curriculumTopic(month: string, week: number): { title: string; detail: string } {
  const p = PLAN[month];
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

/** The plan for one month ("2027-01"), if the sheet has it. */
export function monthPlan(month: string): MonthPlan | null {
  return PLAN[month] ?? null;
}

/** Every meeting slot in a plan year for a chapter's weekday: date, plan month and week. */
export function slotsForYear(year: number, weekday: number): { date: string; month: string; week: number }[] {
  const out: { date: string; month: string; week: number }[] = [];
  const d = anchor(year, weekday);
  const end = anchor(year + 1, weekday);
  while (d < end) {
    const date = toKey(d);
    out.push({ date, ...planSlot(date, weekday) });
    d.setUTCDate(d.getUTCDate() + 7);
  }
  return out;
}

/** The four optional (holiday) weeks each year: July wk 1, November wk 4, December wks 4 and 5. Each chapter decides. */
export function isOptionalWeek(month: string, week: number): boolean {
  const m = month.slice(5, 7);
  return (m === "07" && week === 1) || (m === "11" && week === 4) || (m === "12" && week >= 4);
}

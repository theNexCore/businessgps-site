/**
 * Beyond the weekly meeting: what happens around the chapter rhythm.
 *
 * Periodic social events and givebacks; the annual workshop is its own event.
 * Shown on /in-practice as "Beyond the weekly meeting". Like data/meeting.ts,
 * this describes structure, not calendar dates.
 */

export type ChapterEvent = {
  kind: "social" | "giveback" | "workshop";
  label: string;
  detail: string;
  hex: string;
};

export const legend: ChapterEvent[] = [
  { kind: "social", label: "Periodic social events", detail: "No agenda.", hex: "#01A6C2" },
  { kind: "giveback", label: "Giveback", detail: "The chapter votes where it goes.", hex: "#DF0000" },
  { kind: "workshop", label: "Annual workshop", detail: "All chapters come together.", hex: "#001749" },
];

export const EVENT_TYPES = [
  "Special Event",
  "Social Event",
  "Member Event",
  "Leadership Meeting",
  "Makeup Meeting",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

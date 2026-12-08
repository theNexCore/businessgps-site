export const EVENT_TYPES = [
  "Special Event",
  "Periodic Social Event",
  "Annual Workshop",
  "Member Event",
  "Leadership Meeting",
  "Makeup Meeting",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

/** The eight leadership seats, in the order they are introduced in the room. */
export const SEATS = [
  { name: "Chapter Lead", does: "Sets the tone and runs the meeting. The person you talk to between meetings." },
  { name: "Onboarding Facilitator", does: "Makes sure no one is a stranger by their third meeting. Connects you to two or three people." },
  { name: "Chapter Coach", does: "Owns the teachable point. What gets taught comes from this room." },
  { name: "Growth Keeper", does: "Holds your goals and keeps the spotlight schedule. Tracks referrals, because when it happens, we want to know." },
  { name: "Community Coordinator", does: "Gets the chapter out into the community. Runs the quarterly giveback and reads the announcements." },
  { name: "Welcome Crew Lead", does: "Makes sure no guest ever stands alone. Follows up with every guest within two days." },
  { name: "Keeper of the Clock", does: "Guards the seventy minutes. Starts on time, ends on time." },
  { name: "Event Organizer", does: "Plans one social a quarter. No agenda. That’s the point." },
] as const;

/** Organization-level leadership. More than one person can hold it, in any chapter. */
export const ORG_SEAT = { name: "BusinessGPS Leadership", does: "Leads BusinessGPS across every chapter." } as const;

export type SeatName = (typeof SEATS)[number]["name"] | typeof ORG_SEAT.name;
/** Every seat a leader can assign, in dropdown order. */
export const seatNames = [ORG_SEAT.name, ...SEATS.map((s) => s.name)] as string[];

/** A guest who reaches this many visits is flagged for a membership conversation. */
export const GUEST_VISIT_LIMIT = 3;

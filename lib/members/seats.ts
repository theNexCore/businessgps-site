/** The leadership seats, in the order they are introduced in the room. */
export const SEATS = [
  { name: "Chapter Lead", does: "Sets the tone and runs the meeting. The person you talk to between meetings." },
  { name: "Onboarding Facilitator", does: "Makes sure no one is a stranger by their third meeting. Connects you to two or three people." },
  { name: "Chapter Coach", does: "Owns the teachable point. What gets taught comes from this room." },
  { name: "Growth Keeper", does: "Holds your goals and keeps the spotlight schedule. Tracks referrals, because when it happens, we want to know." },
  { name: "Community Coordinator", does: "Gets the chapter out into the community. Runs the quarterly giveback and reads the announcements." },
  { name: "Welcome Crew Lead", does: "Makes sure no guest ever stands alone. Follows up with every guest within two days." },
  { name: "Keeper of the Clock", does: "Guards the seventy minutes. Starts on time, ends on time." },
  { name: "Event Organizer", does: "Plans one social a quarter. No agenda. That’s the point." },
  { name: "Chapter Launch Coach", does: "Gets the chapter off the ground and coaches every seat through its first six months after launch." },
] as const;

/**
 * Organization-wide leadership. Not a chapter seat: it's the "leader" access level
 * (admins are included), so it sits on top of whatever seat someone holds in a chapter.
 */
export const ORG_LEADERSHIP = { name: "BusinessGPS Leadership", does: "Leads BusinessGPS across every chapter." } as const;

export type SeatName = (typeof SEATS)[number]["name"];
/** The Launch Coach seat retires on its own this many months after the chapter launches. */
export const LAUNCH_COACH_MONTHS = 6;

export const seatNames = SEATS.map((s) => s.name) as string[];

export const SPOTLIGHT_FORMATS = ["The Presentation", "What I’m Working On", "What I’m Struggling With", "The Interview", "I’ve Got an Idea, and I’d Like to Bounce It Off of You", "Speaker’s Choice"] as const;

/** A guest who reaches this many visits is flagged for a membership conversation. */
export const GUEST_VISIT_LIMIT = 3;


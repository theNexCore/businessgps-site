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

export const SPOTLIGHT_FORMATS = ["The Presentation", "What I’m Working On", "The Struggle", "The Interview"] as const;

/** A guest who reaches this many visits is flagged for a membership conversation. */
export const GUEST_VISIT_LIMIT = 3;

/**
 * The full description of each chapter leadership seat, shown to whoever holds it under Materials.
 * Draft wording: edit freely.
 */
export const SEAT_DETAILS: Record<string, { purpose: string; every_week: string[]; docs: string }> = {
  "Chapter Lead": {
    purpose: "You set the tone and run the room. You’re the face of the chapter and the person members call between meetings.",
    every_week: [
      "Read the Facilitator’s guide a few days before the meeting. It sums up every doc for the week.",
      "Open the meeting with the Welcome and Introduction, run the Centerpiece, and bring it home with the Close.",
      "Hand off to the Coach for the teachable point and lean on the Keeper of the Clock to stay on time.",
      "Check in with any member who missed, and with anyone the room should know about.",
    ],
    docs: "Cover sheet, Facilitator’s guide, Welcome, Introduction, Coach’s teachable point, Centerpiece, Keeper of the Clock guide, Close.",
  },
  "Chapter Coach": {
    purpose: "You own the teachable point. What gets taught comes from you, and you help the room put it into practice.",
    every_week: [
      "Prepare the Coach’s teachable point ahead of time and make it your own: one idea, one story.",
      "Teach it in about two minutes, then lead the practice and the debrief.",
      "Work with the Chapter Lead on the Introduction so the lesson lands.",
    ],
    docs: "Cover sheet, Welcome, Introduction, Coach’s teachable point, Keeper of the Clock guide, Close.",
  },
  "Keeper of the Clock": {
    purpose: "You guard the seventy minutes. Start on time, end on time, every time.",
    every_week: [
      "Review the Keeper of the Clock guide for that week’s timing.",
      "Give the Chapter Lead quiet time signals so each segment stays on track.",
      "Call the close on time, even when the room is having fun.",
    ],
    docs: "Cover sheet, Welcome, Keeper of the Clock guide, Close.",
  },
  "Growth Keeper": {
    purpose: "You hold the chapter’s goals and keep the spotlight schedule. When a referral happens, you make sure we know about it.",
    every_week: [
      "Keep three spotlights scheduled each month and remind each person two weeks out.",
      "Encourage members to log every referral they give and get in the back office.",
      "Share the chapter’s referral and win numbers when the room needs a boost.",
    ],
    docs: "Cover sheet, Welcome, Close.",
  },
  "Onboarding Facilitator": {
    purpose: "No one is a stranger by their third meeting. You connect every new member to two or three people who can help them.",
    every_week: [
      "Meet each new member, learn what they do and who they need to know.",
      "Make two or three introductions in their first month.",
      "Check that their profile and ideal referral are filled in.",
    ],
    docs: "Cover sheet, Welcome, Close.",
  },
  "Community Coordinator": {
    purpose: "You get the chapter out into the community. You run the quarterly giveback and read the announcements.",
    every_week: [
      "Read the announcements at the meeting.",
      "Plan the quarterly giveback and rally the room for it.",
    ],
    docs: "Cover sheet, Welcome, Close.",
  },
  "Welcome Crew Lead": {
    purpose: "No guest ever stands alone. You greet every guest and follow up within two days.",
    every_week: [
      "Greet guests at the door and pair each one with a member.",
      "Check every guest in so they’re on record.",
      "Follow up with each guest within two days and invite them back.",
    ],
    docs: "Cover sheet, Welcome, Close.",
  },
  "Event Organizer": {
    purpose: "You plan one social a quarter. No agenda. That’s the point.",
    every_week: [
      "Pick a date and place for the next social and submit it as an event.",
      "Remind the room as it gets close.",
    ],
    docs: "Cover sheet, Welcome, Close.",
  },
  "Chapter Launch Coach": {
    purpose: "You get the chapter off the ground and coach every seat through its first six months after launch.",
    every_week: [
      "Sit in with the Chapter Lead and Coach before the meeting.",
      "Give each seat holder one piece of feedback after the meeting.",
      "Flag anything the chapter needs from BusinessGPS.",
    ],
    docs: "Cover sheet, Welcome, Close.",
  },
};

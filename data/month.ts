/**
 * The BusinessGPS month: the same rhythm in every chapter.
 * Any week is a good week to visit; members are present every week.
 *
 * `body` is the full description on /in-practice; `short` is the one line on
 * the home page timeline.
 */
export type MonthWeek = {
  week: string;
  name: string;
  body: string;
  short: string;
  /** Shown beside the week label when the week doesn't happen every month. */
  optional?: string;
};

export const monthWeeks: MonthWeek[] = [
  {
    week: "Week 1",
    name: "Focus10",
    body: "A rotating monthly topic tied to the areas of the Focus10 that matter most. Practical lessons to help you understand and improve, all rooted in growth and honest self-assessment.",
    short: "This month's Focus10 topic, and how to put it to work.",
  },
  {
    week: "Week 2",
    name: "Book & Principle",
    body: "The month’s book, and one timeless principle with an exercise to put it to work the same week.",
    short: "The month's book and one timeless principle.",
  },
  {
    week: "Week 3",
    name: "Spotlights",
    body: "Three members. Who they are, what they’re working on, what they need. Learn about them, help them, and help yourself along the way.",
    short: "Three members: who they are and what they need.",
  },
  {
    week: "Week 4",
    name: "L.I.N.K.",
    body: "Listen, Invest, Nurture or Kindle, practiced together in the room, not just talked about.",
    short: "One practice, done together in the room.",
  },
  {
    week: "Week 5",
    name: "Speed Networking",
    body: "When a month has a fifth meeting: pairs, rounds, the same questions, then the room compares notes.",
    short: "Pairs, rounds, then the room compares notes.",
    optional: "when a month has a fifth week",
  },
];

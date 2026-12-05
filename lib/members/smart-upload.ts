/**
 * Works out where a chapter file belongs from its file name, so a whole month
 * can be uploaded at once. Name files like:
 *   BusinessGPS-Facilitator-Guide-2027-01-07.pdf   → leaders, the Jan 7 meeting
 *   BusinessGPS-Handout-2027-01-07.pdf             → every member, the Jan 7 meeting
 *   BusinessGPS-Member-Packet-January-2027.pdf     → every member, January (no single week)
 * "Dec-3" or "December 3" style dates work too.
 */
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export type Guess = { title: string; date: string | null; month: string | null; audience: string[] };

export function guessFromFilename(filename: string, today: string): Guess {
  const stem = filename.replace(/\.[a-z0-9]+$/i, "");
  const words = stem.replace(/[_]+/g, "-");
  const lower = words.toLowerCase();

  // Audience by what the file is.
  const leaderOnly = /(facilitator|cheat|huddle|leader|run-?of-?show|walkthrough|script)/.test(lower);
  const audience = leaderOnly ? ["leaders"] : ["all"];

  // When it is: ISO date first, then "Dec-3" / "December 3", then a bare month + year.
  let date: string | null = null;
  let month: string | null = null;
  const iso = words.match(/(20\d\d)-(\d{1,2})-(\d{1,2})/);
  const [ty, tm] = today.split("-").map(Number);
  if (iso) {
    date = `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  } else {
    const md = lower.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-\s]?(\d{1,2})(?![\d])(?:[-\s](20\d\d))?/);
    if (md && Number(md[2]) <= 31 && !/^(20\d\d)$/.test(md[2])) {
      const mi = MONTHS.indexOf(md[1]) + 1;
      const y = md[3] ? Number(md[3]) : mi < tm - 1 ? ty + 1 : ty;
      date = `${y}-${String(mi).padStart(2, "0")}-${md[2].padStart(2, "0")}`;
    } else {
      const my = lower.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-\s]?(20\d\d)/);
      if (my) month = `${MONTH_NAMES[MONTHS.indexOf(my[1])]} ${my[2]}`;
    }
  }

  const title = words
    .replace(/^businessgps-?/i, "")
    .replace(/(20\d\d)-(\d{1,2})-(\d{1,2})/, "")
    .replace(/-+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  return { title: title || stem, date, month, audience };
}

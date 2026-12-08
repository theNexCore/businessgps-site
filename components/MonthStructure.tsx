import { monthWeeks } from "@/data/month";

/** One colour per week, in order: Focus10, Book & Principle, Spotlights, L.I.N.K., Speed Networking. */
const weekColors = ["bg-blue", "bg-tealink", "bg-redink", "bg-navy", "bg-slate"];

/**
 * The month, week by week, as a numbered timeline: 48px circles on a 2px faint
 * line. `layout="responsive"` runs horizontally from lg and vertically below;
 * `layout="vertical"` stays vertical everywhere.
 *
 * `brief` swaps each week's full body for its one-line version.
 */
export function MonthStructure({
  layout = "vertical",
  brief = false,
}: {
  layout?: "responsive" | "vertical";
  brief?: boolean;
}) {
  const horizontal = layout === "responsive";

  return (
    <ol className={`relative grid gap-8 ${horizontal ? "lg:grid-cols-5 lg:gap-6" : ""}`}>
      {/* The connecting line: down the circles' centres, or across them from lg. */}
      <span
        aria-hidden="true"
        className={`absolute bottom-6 left-6 top-6 w-0.5 -translate-x-1/2 bg-faint ${
          horizontal ? "lg:bottom-auto lg:left-[10%] lg:right-[10%] lg:top-6 lg:h-0.5 lg:w-auto lg:translate-x-0" : ""
        }`}
      />
      {monthWeeks.map((w, i) => (
        <li
          key={w.week}
          className={`relative flex gap-5 ${horizontal ? "lg:flex-col lg:items-center lg:gap-4 lg:text-center" : ""}`}
        >
          <span
            className={`font-display relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-extrabold text-white ring-8 ring-white ${weekColors[i]}`}
            aria-hidden="true"
          >
            {i + 1}
          </span>
          <div className="pt-1">
            <p className="eyebrow text-slate">
              {w.week}
              {w.optional ? <span className="normal-case tracking-normal"> &middot; {w.optional}</span> : null}
            </p>
            <h3 className="text-h4 mt-1 text-navy">{w.name}</h3>
            <p className={`mt-2 text-base leading-relaxed text-slate ${brief ? "" : "max-w-2xl"}`}>
              {brief ? w.short : w.body}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

import { CompassPoint } from "./BrandGeometry";
import { SectionHeading } from "./ui";

function Sign({ kind }: { kind: "plus" | "minus" }) {
  return (
    <svg viewBox="0 0 24 24" className="mt-1 h-[18px] w-[18px] shrink-0" aria-hidden="true">
      <path
        d={kind === "plus" ? "M12 4v16M4 12h16" : "M4 12h16"}
        stroke={kind === "plus" ? "#018197" : "#DF0000"}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * "Is BusinessGPS for you?" — the self-selection block.
 * Shared by the home page and /what-it-is, so the two can never drift.
 */

const wants = [
  "To grow.",
  "To be better.",
  "To be an active part of transforming your community.",
  "To build authentic relationships.",
  "Real opportunity that creates real, transformative results.",
];

const dontWants = [
  "To be forced to give referrals to people you wouldn't do business with.",
  "Made-up referrals wasting your time and everyone else's.",
  "The same elevator pitch, week after week, year after year.",
  "Another networking event.",
];

function Column({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "want" | "dont";
}) {
  return (
    <div className={tone === "want" ? "" : "lg:border-l lg:border-faint lg:pl-12"}>
      <h3 className="text-h3 text-navy">{title}</h3>
      <ul className="mt-7 space-y-4">
        {items.map((item) => (
          <li key={item} className="flex gap-3.5">
            <Sign kind={tone === "want" ? "plus" : "minus"} />
            <span className="text-lg leading-relaxed text-navy">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SelfSelect({ heading = "Is BusinessGPS for you?" }: { heading?: string }) {
  return (
    <div>
      <SectionHeading className="max-w-2xl">{heading}</SectionHeading>

      {/* Italic, the same treatment "GPS" carries in the wordmark. Tealink, not
          red: red is never used for text, and the page's one red is Apply. */}
      <p className="mt-4 text-2xl font-extrabold italic tracking-tight text-tealink sm:text-3xl">
        It is if&hellip;
      </p>

      <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <Column title="You want:" items={wants} tone="want" />
        <Column title="You don't want:" items={dontWants} tone="dont" />
      </div>

      {/* max-w-5xl, not 4xl: at 4xl the badge wraps below its line instead of
          sitting beside it. */}
      <div className="mt-14 max-w-5xl">
        <p className="text-balance text-2xl font-extrabold leading-tight tracking-tight text-navy sm:text-3xl">
          We know &mdash; because those are all the things we wanted, and all the things we
          didn&rsquo;t want.
        </p>

        {/* The badge does the bragging so the sentence doesn't have to. */}
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <p className="text-balance text-2xl font-extrabold leading-tight tracking-tight text-navy sm:text-3xl">
            When we couldn&rsquo;t find it, we built it from scratch.
          </p>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-navy px-4 py-2 text-sm font-bold tracking-tight text-white">
            <CompassPoint tone="teal" size="h-3.5 w-3.5" />
            Nearly ten years running
          </span>
        </div>
      </div>
    </div>
  );
}

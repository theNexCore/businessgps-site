import { meetingBlocks, TOTAL_MINUTES } from "@/data/meeting";

/**
 * The seventy-minute meeting as one horizontal segmented bar. Segment width
 * comes from `weight` in data/meeting.ts; the labels show durations only and
 * never a clock time. On phones the labels drop below the bar as a list, so
 * nothing is squeezed into a narrow segment.
 */
export function MeetingBar({ className = "" }: { className?: string }) {
  const total = meetingBlocks.reduce((sum, block) => sum + block.weight, 0);
  const description = meetingBlocks.map((block) => `${block.name}, ${block.duration}`).join("; ");

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-display text-sm font-bold uppercase tracking-[0.12em] text-navy">
          {TOTAL_MINUTES} minutes
        </p>
        <p className="font-display text-sm font-bold uppercase tracking-[0.12em] text-redink">Hard stop</p>
      </div>

      <div
        role="img"
        aria-label={`How a ${TOTAL_MINUTES}-minute BusinessGPS meeting runs: ${description}. Hard stop at ${TOTAL_MINUTES} minutes.`}
        className="mt-3 flex h-4 gap-1 overflow-hidden rounded-full sm:h-5"
      >
        {meetingBlocks.map((block) => (
          <span
            key={block.number}
            className="block h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(block.weight / total) * 100}%`, backgroundColor: block.hex }}
          />
        ))}
      </div>

      {/* Desktop: each label sits under its own segment. */}
      <ol className="mt-4 hidden gap-1 md:flex" aria-hidden="true">
        {meetingBlocks.map((block) => (
          <li key={block.number} className="min-w-0 pr-2" style={{ width: `${(block.weight / total) * 100}%` }}>
            <p className="text-small font-semibold leading-snug text-navy">{block.name.replace(/^The /, "")}</p>
            <p className="text-small text-slate">{block.duration}</p>
          </li>
        ))}
      </ol>

      {/* Phones: the same five, as a list. */}
      <ol className="mt-5 space-y-3 md:hidden" aria-hidden="true">
        {meetingBlocks.map((block) => (
          <li key={block.number} className="flex items-center gap-3">
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: block.hex }} />
            <span className="text-base font-semibold text-navy">{block.name.replace(/^The /, "")}</span>
            <span className="text-small ml-auto text-slate">{block.duration}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

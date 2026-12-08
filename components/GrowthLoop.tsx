/**
 * Why it's called BusinessGPS: the loop. People build relationships, relationships
 * build business, business builds people, and around again. Four inline steps
 * joined by arrows — no cards — stacking on phones.
 */
const steps = ["We build people", "People build relationships", "Relationships build business", "Business builds people"];

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-6 w-6 shrink-0 text-teal ${className}`} aria-hidden="true">
      <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function GrowthLoop() {
  return (
    <div>
      <ol className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-5">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-5">
            <span className="font-display text-xl font-bold leading-tight tracking-tight text-white lg:text-[1.375rem]">
              {s}
            </span>
            {i < steps.length - 1 ? <Arrow className="rotate-90 lg:rotate-0" /> : null}
          </li>
        ))}
      </ol>
      {/* The last step feeds the first. */}
      <p className="eyebrow mt-6 flex items-center gap-2 text-teal">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        And around again
      </p>
    </div>
  );
}

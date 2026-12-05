/**
 * Why it's called BusinessGPS: the loop. People build relationships, relationships
 * build business, business builds people, and around again. Drawn as a closed ring
 * of four steps so it reads as a cycle, not a slogan.
 */
const steps = ["We build people", "People build relationships", "Relationships build business", "Business builds people"];

export function GrowthLoop() {
  return (
    <div className="relative mx-auto max-w-4xl">
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s} className="relative rounded-2xl bg-white/10 px-5 py-6 text-center">
            <span className="block text-xs font-bold uppercase tracking-[0.16em] text-teal">{String(i + 1).padStart(2, "0")}</span>
            <span className="mt-2 block text-lg font-extrabold leading-tight tracking-tight text-white">{s}</span>
            {i < steps.length - 1 && (
              <span aria-hidden="true" className="absolute -right-3.5 top-1/2 z-10 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-teal text-sm font-bold text-navy lg:flex">→</span>
            )}
          </li>
        ))}
      </ol>
      {/* The return path: the last step feeds the first. */}
      <div aria-hidden="true" className="mx-6 mt-3 hidden h-6 rounded-b-2xl border-x-2 border-b-2 border-dashed border-teal/70 lg:block" />
      <p className="mt-3 text-center text-sm font-bold uppercase tracking-[0.16em] text-teal">And around again</p>
    </div>
  );
}

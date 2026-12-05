import { monthWeeks } from "@/data/month";

/** The month, week by week. */
export function MonthStructure() {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {monthWeeks.map((w, i) => (
        <li key={w.week} className={`rounded-2xl border border-faint p-6 ${i === 4 ? "bg-white" : "bg-wash"}`}>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue">{w.week}</p>
          <p className="mt-2 text-xl font-extrabold tracking-tight text-navy">{w.name}</p>
          <p className="mt-3 text-sm leading-relaxed text-navy/75">{w.body}</p>
        </li>
      ))}
    </ol>
  );
}

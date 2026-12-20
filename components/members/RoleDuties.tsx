import roles from "@/data/roles.json";

const ROLES = roles as Record<string, { intro: string; duties: string[] }>;

/** A seat's summary (from its role description) and a link to the full sheet. */
export function RoleDuties({ seat, light = false, docId }: { seat: string; light?: boolean; docId?: number | null }) {
  const r = ROLES[seat];
  const muted = light ? "text-white/90" : "text-navy/85";
  const strong = light ? "text-white" : "text-navy";
  if (!r) return <p className={`text-left ${muted}`}>Your role description is <span className="font-bold">coming soon</span>.</p>;
  return (
    <div className={`space-y-4 text-left ${muted}`}>
      <div>
        <p className={`font-bold ${strong}`}>How you introduce yourself at the Welcome</p>
        <p className="mt-1 italic">“{r.intro}”</p>
      </div>
      <div>
        <p className={`font-bold ${strong}`}>As the {seat}, you</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">{r.duties.map((d) => <li key={d}>{d.replace(/^I will /, "").replace(/^./, (c) => c.toUpperCase())}</li>)}</ul>
      </div>
      {docId && <a href={`/members/files/${docId}`} target="_blank" rel="noopener noreferrer" className={`inline-block font-bold underline ${strong}`}>Read the full {seat} sheet</a>}
    </div>
  );
}

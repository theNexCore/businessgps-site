import { SEAT_DETAILS } from "@/lib/members/seats";

/** The full duties for one chapter leadership seat. */
export function RoleDuties({ seat, light = false }: { seat: string; light?: boolean }) {
  const d = SEAT_DETAILS[seat];
  if (!d) return null;
  const muted = light ? "text-white/90" : "text-navy/85";
  const strong = light ? "text-white" : "text-navy";
  return (
    <div className={`space-y-4 text-left ${muted}`}>
      <p className="text-lg">{d.purpose}</p>
      <div>
        <p className={`font-bold ${strong}`}>Every meeting</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">{d.every_week.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
      <p><span className={`font-bold ${strong}`}>Your weekly docs:</span> {d.docs} They show on Home under This week.</p>
    </div>
  );
}

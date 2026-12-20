/** A seat's duties: links to the role description once it's posted under Materials. */
export function RoleDuties({ light = false, docId }: { seat: string; light?: boolean; docId?: number | null }) {
  const cls = light ? "text-white/90" : "text-navy/80";
  if (docId) {
    return (
      <p className={`text-left ${cls}`}>
        <a href={`/members/files/${docId}`} target="_blank" rel="noopener noreferrer" className={`font-bold underline ${light ? "text-white" : "text-blue"}`}>Read your role description</a>
        {" "}· all roles and the expectations are under Materials.
      </p>
    );
  }
  return <p className={`text-left ${cls}`}>Your full role description and what you do each meeting are <span className="font-bold">coming soon</span>.</p>;
}

/** A seat's full duties. Jim is writing these; until then, a placeholder. */
export function RoleDuties({ light = false }: { seat: string; light?: boolean }) {
  return (
    <p className={`text-left ${light ? "text-white/90" : "text-navy/80"}`}>
      Your full role description and what you do each meeting are <span className="font-bold">coming soon</span>.
    </p>
  );
}

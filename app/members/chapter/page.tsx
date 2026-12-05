import { requireMember } from "@/lib/members/dal";
import { chapterMembers } from "@/lib/members/queries";
import { ORG_LEADERSHIP, SEATS } from "@/lib/members/seats";
import { Card } from "@/components/members/fields";

export const metadata = { title: "My Chapter" };

export default async function ChapterPage() {
  const me = await requireMember();
  const people = await chapterMembers(me.chapter_id);
  const orgLeaders = people.filter((p) => p.role !== "member");
  const bySeat = new Map(people.filter((p) => p.seat).map((p) => [p.seat as string, p]));

  return (
    <div className="space-y-6">
      {orgLeaders.length > 0 && (
        <Card eyebrow={ORG_LEADERSHIP.name} title={orgLeaders.map((p) => p.name).join(" · ")}>
          <p className="text-navy/70">{ORG_LEADERSHIP.does}</p>
        </Card>
      )}

      <Card eyebrow="Leadership" title="The eight seats">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SEATS.map((s) => {
            const holder = bySeat.get(s.name);
            return (
              <li key={s.name} className="rounded-2xl bg-wash p-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue">{s.name}</p>
                <p className={`mt-2 text-lg font-bold ${holder ? "text-navy" : "text-navy/40"}`}>{holder ? holder.name : "Open seat"}</p>
                <p className="mt-2 text-sm text-navy/70">{s.does}</p>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card eyebrow={`${people.length} members`} title="Who’s in the room">
        <ul className="grid gap-4 md:grid-cols-2">
          {people.map((p) => (
            <li key={p.id} className="rounded-2xl border border-faint p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-lg font-bold">{p.name}</p>
                {p.seat && <span className="rounded-full bg-navy px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">{p.seat}</span>}
              </div>
              {(p.business || p.industry) && (
                <p className="font-semibold text-blue">
                  {p.business}
                  {p.business && p.industry ? " · " : ""}
                  <span className="font-normal text-navy/70">{p.industry}</span>
                </p>
              )}
              {p.bio && <p className="mt-2 text-sm text-navy/80">{p.bio}</p>}
              {p.ideal_referral && (
                <p className="mt-2 text-sm"><span className="font-bold">Great referral:</span> {p.ideal_referral}</p>
              )}
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <a href={`mailto:${p.email}`} className="font-semibold text-blue hover:underline">{p.email}</a>
                {p.phone && <a href={`tel:${p.phone}`} className="font-semibold text-blue hover:underline">{p.phone}</a>}
                {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue hover:underline">Website</a>}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

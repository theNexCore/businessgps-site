import { requireMember } from "@/lib/members/dal";
import { chapterMembers, chapterMeetingsInYear, lastSpotlights, spotlightsBetween, todayCentral } from "@/lib/members/queries";
import { fmtDate } from "@/components/members/fields";
import { ORG_LEADERSHIP, SEATS } from "@/lib/members/seats";
import { Card } from "@/components/members/fields";
import { ChapterCalendar } from "@/components/members/ChapterCalendar";

export const metadata = { title: "My Chapter" };

export default async function ChapterPage() {
  const me = await requireMember();
  const people = await chapterMembers(me.chapter_id);
  const [ty, tm] = todayCentral().split("-").map(Number);
  const monthStart = `${ty}-${String(tm).padStart(2, "0")}-01`;
  const monthEnd = new Date(Date.UTC(ty, tm, 0)).toISOString().slice(0, 10);
  const thisYear = ty;
  const nextYear = ty + 1;
  const [monthSpots, lastSpots, meetingsThis, meetingsNext] = await Promise.all([
    spotlightsBetween(me.chapter_id, monthStart, monthEnd),
    lastSpotlights(me.chapter_id),
    chapterMeetingsInYear(me.chapter_id, thisYear),
    chapterMeetingsInYear(me.chapter_id, nextYear),
  ]);
  const allMeetings = [...meetingsThis, ...meetingsNext];
  const spotBy = new Map(lastSpots.map((s) => [s.member_id, s]));
  const orgLeaders = people.filter((p) => p.role !== "member");
  const bySeat = new Map(people.flatMap((p) => (p.seats ?? (p.seat ? [p.seat] : [])).map((st) => [st, p] as const)));

  return (
    <div className="space-y-6">
      {orgLeaders.length > 0 && (
        <Card eyebrow={ORG_LEADERSHIP.name} title={orgLeaders.map((p) => p.name).join(" · ")}>
          <p className="text-navy/70">{ORG_LEADERSHIP.does}</p>
        </Card>
      )}

      <Card eyebrow="Spotlights" title="This month’s spotlights">
        {monthSpots.length ? (
          <ul className="grid gap-3 sm:grid-cols-3">
            {monthSpots.map((s) => (
              <li key={`${s.meeting_id}-${s.member_id}`} className="rounded-2xl bg-wash p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-blue">{fmtDate(s.meets_on)}</p>
                <p className="mt-1 text-lg font-bold">{s.name}</p>
                {s.business && <p className="text-sm text-navy/70">{s.business}</p>}
                {s.format && <p className="mt-1 text-xs font-semibold text-navy/60">{s.format}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="text-navy/60">No spotlights scheduled this month yet.</p>}
      </Card>

      <Card eyebrow="Chapter Calendar" title="Meetings">
        <ChapterCalendar meetings={allMeetings} />
      </Card>

      <Card eyebrow="Leadership" title="Leadership seats">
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
              <div className="mb-3 flex items-center gap-3">
                {p.photo_url ? (
                  <img src={p.photo_url} alt={p.name} className="h-12 w-12 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy/10 text-xl font-bold text-navy/40">
                    {p.name[0]}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-lg font-bold leading-tight">{p.name}</p>
                  {(p.seats ?? (p.seat ? [p.seat] : [])).map((st) => <span key={st} className="mr-1 inline-block rounded-full bg-navy px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">{st}</span>)}
                </div>
                <span className="ml-auto text-xs font-bold text-blue whitespace-nowrap">
                  {spotBy.get(p.id)?.next_on ? `Spotlight ${fmtDate(spotBy.get(p.id)!.next_on!)}` : spotBy.get(p.id)?.last_on ? `Last ${fmtDate(spotBy.get(p.id)!.last_on!, { month: "short", year: "numeric" })}` : "No spotlight yet"}
                </span>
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

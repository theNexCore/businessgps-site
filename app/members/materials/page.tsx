import { isLeader, requireMember } from "@/lib/members/dal";
import { canSeeMaterial, type MaterialRow } from "@/lib/members/db";
import { materialsList, materialsReleased, todayCentral } from "@/lib/members/queries";
import { Card, fmtDate } from "@/components/members/fields";

export const metadata = { title: "Materials" };

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

function List({ items }: { items: MaterialRow[] }) {
  return (
    <ul className="divide-y divide-faint">
      {items.map((m) => (
        <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p className="font-bold">{m.title}</p>
            <p className="text-sm text-navy/60">
              {[m.month, kb(m.size_bytes)].filter(Boolean).join(" · ")}
              {!m.audience.includes("all") && ` · For: ${m.audience.join(", ")}`}
            </p>
            {m.note && <p className="mt-1 text-sm text-navy/80">{m.note}</p>}
            {m.filename.match(/\.(mp3|m4a|wav)$/i) && <audio controls preload="none" src={`/members/files/${m.id}`} className="mt-3 w-full max-w-md" />}
          </div>
          <a href={`/members/files/${m.id}`} className="rounded-full bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-blue">Download</a>
        </li>
      ))}
    </ul>
  );
}

export default async function MaterialsPage() {
  const me = await requireMember();
  const leader = isLeader(me);
  const today = todayCentral();
  const admin = me.role === "admin";
  const all = (await materialsList(me.chapter_id)).filter(
    (m) => (admin || canSeeMaterial(m.audience, me)) && (admin || materialsReleased(m.meets_on, today)),
  );

  // Week by week: one card per meeting that has files, this week first, then upcoming, then past.
  const weeks = new Map<number, { meets_on: string; title: string; items: MaterialRow[] }>();
  for (const m of all.filter((x) => x.meeting_id && x.meets_on)) {
    const w = weeks.get(m.meeting_id!) ?? { meets_on: m.meets_on!, title: m.meeting_title ?? "", items: [] };
    w.items.push(m);
    weeks.set(m.meeting_id!, w);
  }
  const ordered = [...weeks.values()];
  const upcoming = ordered.filter((w) => w.meets_on >= today).sort((a, b) => a.meets_on.localeCompare(b.meets_on));
  const past = ordered.filter((w) => w.meets_on < today).sort((a, b) => b.meets_on.localeCompare(a.meets_on));

  const general = all.filter((m) => !m.meeting_id);
  const forAll = general.filter((m) => m.audience.includes("all"));
  const forMe = general.filter((m) => !m.audience.includes("all"));

  return (
    <div className="space-y-6">
      {upcoming.map((w, i) => (
        <Card key={w.meets_on} eyebrow={i === 0 ? `This week · ${fmtDate(w.meets_on)}` : fmtDate(w.meets_on)} title={w.title}>
          <List items={w.items} />
        </Card>
      ))}

      <Card eyebrow="Everyone" title="Member materials">
        {forAll.length ? <List items={forAll} /> : <p className="text-navy/60">Nothing here yet.</p>}
      </Card>
      {(leader || forMe.length > 0) && (
        <Card eyebrow={me.seat ?? "Leadership"} title={me.seat ? `For your seat: ${me.seat}` : "For leadership"}>
          {forMe.length ? <List items={forMe} /> : <p className="text-navy/60">Nothing for your seat yet.</p>}
        </Card>
      )}

      {past.length > 0 && (
        <Card eyebrow="Archive" title="Past weeks">
          <div className="space-y-5">
            {past.map((w) => (
              <div key={w.meets_on}>
                <p className="text-sm font-bold text-blue">{fmtDate(w.meets_on)} · {w.title}</p>
                <List items={w.items} />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

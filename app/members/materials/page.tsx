import { isLeader, requireMember } from "@/lib/members/dal";
import { canSeeMaterial, type MaterialRow } from "@/lib/members/db";
import { materialsList } from "@/lib/members/queries";
import { Card, fmtDate } from "@/components/members/fields";

export const metadata = { title: "Materials" };

function List({ items }: { items: MaterialRow[] }) {
  return (
    <ul className="divide-y divide-faint">
      {items.map((m) => (
        <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <p className="font-bold">{m.title}</p>
            <p className="text-sm text-navy/60">
              {[m.month, kb(m.size_bytes), `Added ${fmtDate(m.uploaded_at)}`].filter(Boolean).join(" · ")}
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

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

export default async function MaterialsPage() {
  const me = await requireMember();
  const all = (await materialsList(me.chapter_id)).filter((m) => me.role === "admin" || canSeeMaterial(m.audience, me));
  const forAll = all.filter((m) => m.audience.includes("all"));
  const forMe = all.filter((m) => !m.audience.includes("all"));


  return (
    <div className="space-y-6">
      <Card eyebrow="Everyone" title="Member materials">
        {forAll.length ? <List items={forAll} /> : <p className="text-navy/60">Nothing here yet.</p>}
      </Card>
      {(isLeader(me) || forMe.length > 0) && (
        <Card eyebrow={me.seat ?? "Leadership"} title={me.seat ? `For your seat: ${me.seat}` : "For leadership"}>
          {forMe.length ? <List items={forMe} /> : <p className="text-navy/60">Nothing for your seat yet.</p>}
        </Card>
      )}
    </div>
  );
}

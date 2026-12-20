import { requireMember } from "@/lib/members/dal";
import { type MaterialRow } from "@/lib/members/db";
import { addMonths, bookMonthKey, materialsList, todayCentral } from "@/lib/members/queries";
import { Card } from "@/components/members/fields";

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
  const today = todayCentral();
  const all = await materialsList(me.chapter_id);
  // Members get two things here: the Spotlight teaser and each month's Month at a glance.
  // Next month's appears on the 20th, same as everything else for next month.
  const thisMonth = today.slice(0, 7);
  const lastVisible = Number(today.slice(8, 10)) >= 20 ? addMonths(thisMonth, 1) : thisMonth;
  const teaser = all.find((m) => m.slot === "spotlight-teaser" && m.filename !== "__na__");
  const months = all
    .filter((m) => m.slot === "packet" && m.filename !== "__na__" && m.month && (bookMonthKey(m.month) ?? "9999") <= lastVisible)
    .sort((a, b) => (bookMonthKey(b.month!) ?? "").localeCompare(bookMonthKey(a.month!) ?? ""));

  return (
    <div className="space-y-6">
      <Card eyebrow="Spotlight" title="Spotlight teaser">
        {teaser ? <List items={[teaser]} /> : <p className="text-navy/60">Coming soon.</p>}
      </Card>
      <Card eyebrow="Every month" title="Month at a glance">
        {months.length ? <List items={months} /> : <p className="text-navy/60">This month’s isn’t posted yet.</p>}
      </Card>
    </div>
  );
}

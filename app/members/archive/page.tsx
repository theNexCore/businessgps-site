import { requireMember } from "@/lib/members/dal";
import { canSeeMaterial } from "@/lib/members/db";
import { addMonths, archiveBooks, bookMonthKey, todayCentral } from "@/lib/members/queries";
import { Card } from "@/components/members/fields";

export const metadata = { title: "Archive" };

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

const SLOT_LABEL: Record<string, string> = {
  "book-summary": "Book summary",
  packet: "Month at a glance",
  handout: "Additional docs",
};

export default async function ArchivePage() {
  const me = await requireMember();
  const today = todayCentral().slice(0, 7);
  const allBooks = await archiveBooks(me.chapter_id);
  // Only show months that have already started
  // Only the book summary and its two audio versions stay forever. Every other doc shows for
  // this month and last month only, and leadership docs only to the seats they're for. Admins see everything.
  const recentFrom = addMonths(today, -1);
  const books = allBooks.filter((b) => {
    const k = bookMonthKey(b.month);
    return k && k <= today;
  }).map((b) => ({
    ...b,
    materials: b.materials.filter((m) => {
      if (me.role === "admin") return true;
      if (!canSeeMaterial(m.audience, me)) return false;
      const keeper = m.slot === "book-summary" || m.id === b.summary_material_id || m.id === b.audio_material_id || m.id === b.audio_alt_material_id;
      return keeper || (bookMonthKey(b.month) ?? "") >= recentFrom;
    }),
  }));

  if (!books.length) {
    return (
      <div className="rounded-[var(--radius-panel)] bg-wash px-6 py-10 text-center text-navy/60">
        No archive yet — materials from past months will appear here.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Archive</h1>
      {books.map((b) => (
        <Card key={b.id} eyebrow={b.month} title={b.title}>
          {b.author && <p className="mb-3 text-sm text-navy/60">by {b.author}</p>}
          {b.why && <p className="mb-4 text-sm text-navy/80">{b.why}</p>}
          {b.materials.length > 0 ? (
            <ul className="divide-y divide-faint">
              {b.materials.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-bold">{m.title}</p>
                    <p className="text-sm text-navy/55">
                      {[m.slot ? SLOT_LABEL[m.slot] ?? m.slot : null, kb(m.size_bytes)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <a
                    href={`/members/files/${m.id}`}
                    className="rounded-full border-2 border-navy px-4 py-1.5 text-sm font-bold text-navy hover:bg-navy hover:text-white"
                  >
                    Download
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-navy/55">No files uploaded for this month.</p>
          )}
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            {b.kindle_url && <a href={b.kindle_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue hover:underline">Kindle</a>}
            {b.paperback_url && <a href={b.paperback_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue hover:underline">Paperback</a>}
            {b.audible_url && <a href={b.audible_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue hover:underline">Audible</a>}
          </div>
        </Card>
      ))}
    </div>
  );
}

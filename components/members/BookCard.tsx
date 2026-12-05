import type { Book } from "@/lib/members/db";
import { Card, fmtDate } from "./fields";

export function BookCard({ book, next = false }: { book: Book; next?: boolean }) {
  const links = [
    { href: book.kindle_url, label: "Kindle" },
    { href: book.paperback_url, label: "Order the book" },
    { href: book.audible_url, label: "Audible" },
  ].filter((l): l is { href: string; label: string } => !!l.href);

  return (
    <Card eyebrow={`${next ? "Next" : "This"} month’s book · ${book.month}`} title={book.title}>
      {book.author && <p className="-mt-3 font-semibold text-navy/70">by {book.author}</p>}
      {book.discuss_on && (
        <p className="mt-2 font-bold text-blue">We discuss it {fmtDate(book.discuss_on, { weekday: "long", month: "long", day: "numeric" })}</p>
      )}
      {book.why && <p className="mt-2 text-navy/80">{book.why}</p>}
      {book.audio_material_id && (
        <div className="mt-5">
          <p className="text-sm font-bold text-navy">Listen to our summary</p>
          <audio controls preload="none" src={`/members/files/${book.audio_material_id}`} className="mt-2 w-full" />
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        {book.summary_material_id && (
          <a href={`/members/files/${book.summary_material_id}`} className="rounded-full bg-redink px-5 py-2.5 text-sm font-bold text-white hover:bg-[#b30000]">
            Read our summary
          </a>
        )}
        {links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer"
            className="rounded-full border-2 border-navy/20 px-5 py-2 text-sm font-bold text-navy hover:border-navy">
            {l.label}
          </a>
        ))}
      </div>
    </Card>
  );
}

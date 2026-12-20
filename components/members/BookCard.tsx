import type { Book } from "@/lib/members/db";
import { bookMonthKey } from "@/lib/members/queries";
import { Card } from "./fields";
import { BookAudio } from "./BookAudio";

export function BookCard({ book, next = false, discussed, bare = false }: { book: Book; next?: boolean; discussed?: string | null; bare?: boolean }) {
  // Links default to a store search for this exact book when none were saved.
  const q = encodeURIComponent(`${book.title} ${book.author ?? ""}`.trim());
  const links = [
    { href: book.kindle_url || `https://www.amazon.com/s?k=${q}&i=digital-text`, label: "Kindle" },
    { href: book.paperback_url || `https://www.amazon.com/s?k=${q}&i=stripbooks`, label: "Order the book" },
    { href: book.audible_url || `https://www.audible.com/search?keywords=${q}`, label: "Audible" },
  ].filter((l): l is { href: string; label: string } => !!l.href);

  const body = (
    <>
      {book.author && <p className="-mt-3 font-semibold text-navy/70">by {book.author}</p>}
      {discussed && <p className="mt-2 font-bold text-blue">We discuss it {discussed}</p>}
      {book.why && <p className="mt-2 text-navy/80">{book.why}</p>}
      {(book.audio_material_id || book.audio_alt_material_id) && (
        <BookAudio male={book.audio_material_id} female={book.audio_alt_material_id}
          maleDuration={book.audio_male_duration} femaleDuration={book.audio_female_duration} femaleName={(bookMonthKey(book.month) ?? "9999") < "2027-01" ? "Laura" : "Ava"} />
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
    </>
  );

  if (bare) {
    return (
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue">{book.month}</p>
        <h3 className="mt-1 mb-4 text-xl font-bold tracking-tight text-navy">{book.title}</h3>
        {body}
      </div>
    );
  }
  return <Card eyebrow={`${next ? "Next" : "This"} month’s book · ${book.month}`} title={book.title}>{body}</Card>;
}

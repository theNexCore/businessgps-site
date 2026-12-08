import { quotes } from "@/data/quotes";

/**
 * Member voices as a static grid: three across on desktop, one column on
 * phones. Real quotes only — anything still marked `live: false` in
 * data/quotes.ts stays off the page until its words come back.
 */
export function QuoteCards() {
  const live = quotes.filter((quote) => quote.live);

  return (
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {live.map((quote) => (
        <li key={quote.name}>
          <figure className="flex h-full flex-col rounded-2xl border border-faint bg-white p-7 sm:p-8">
            <blockquote className="font-quote flex-1 text-[1.25rem] leading-[1.5] text-navy lg:text-[1.375rem]">
              {/* Quotes ship verbatim, paragraph breaks included: the opening
                  mark goes on the first, the closing mark on the last. */}
              {quote.quote.split("\n").map((paragraph, i, all) => (
                <p key={i} className={i > 0 ? "mt-4" : ""}>
                  {i === 0 ? "“" : ""}
                  {paragraph}
                  {i === all.length - 1 ? "”" : ""}
                </p>
              ))}
            </blockquote>
            <figcaption className="text-small mt-7 border-t border-faint pt-5">
              <span className="block font-semibold text-navy">{quote.name}</span>
              <span className="block text-slate">{quote.business}</span>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

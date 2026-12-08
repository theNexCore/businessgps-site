import type { Metadata } from "next";
import Link from "next/link";
import { PullQuote } from "@/components/PullQuote";
import { Band, Eyebrow, PageHero, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "Philosophy",
  description:
    "What we believe. The beliefs BusinessGPS is built on — responsibility to each other, everyone teaching and learning, short bursts and big gains.",
  alternates: { canonical: "/philosophy" },
};

/**
 * Beliefs, not slogans. Each one completes the sentence "We believe…", so the
 * lead-in carries the verb and the statements finish it.
 *
 * This page holds beliefs only — anything describing how a week or a month
 * actually runs lives on /in-practice.
 */
const beliefs = [
  "growth is ongoing, that the right room keeps building who you are, and that trust, not pitching, is how business owners and professionals become leaders.",
  "we have a responsibility to build each other.",
  "that when everyone teaches and everyone learns, transformation happens.",
  "short bursts can equal big gains.",
  "real change is ongoing, built from ordinary weeks that members show up for, every one of them.",
  "BusinessGPS can become the driving force behind real growth — the kind that changes the shape of someone's life, not just their pipeline.",
  "that when L.I.N.K. is practiced, the relationships that come out of it don't have an equal. Nothing else holds up as long.",
  "The Focus10 covers every area of your life worth your attention.",
];

const cards = [
  {
    href: "/philosophy/link",
    eyebrow: "The practices",
    title: "L.I.N.K.",
    body: "Listen. Invest. Nurture. Kindle.",
  },
  {
    href: "/philosophy/focus10",
    eyebrow: "The framework",
    title: "The Focus10",
    body: "Ten focus areas, with you at the center.",
  },
];

export default function PhilosophyPage() {
  return (
    <>
      <PageHero eyebrow="Philosophy" title="What we believe." />

      {/* The beliefs: a numbered list, each one finishing "We believe…". */}
      <Band tone="white">
        <SectionHeading>We believe&hellip;</SectionHeading>

        <ol className="mt-12 divide-y divide-faint border-y border-faint">
          {beliefs.map((belief, i) => (
            <li key={belief} className="flex gap-5 py-7 sm:gap-8 sm:py-8">
              <span className="font-display w-8 shrink-0 pt-0.5 text-lg font-extrabold text-tealink sm:w-10 sm:text-xl">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="text-h4 max-w-4xl text-balance text-navy">
                <span className="text-slate">We believe </span>
                {belief}
              </p>
            </li>
          ))}
        </ol>

        {/* Closes the list — a summary, not one more pillar. */}
        <p className="prose-body mt-12 text-slate">
          Some of these you probably already believe. The rest you can&rsquo;t &mdash; not yet.
          You don&rsquo;t know L.I.N.K., and you don&rsquo;t know the Focus10.
        </p>
      </Band>

      {/* The architecture statement. */}
      <Band tone="paper">
        <Eyebrow>The architecture</Eyebrow>
        <p className="text-h2 max-w-4xl text-balance text-navy">
          Focus10 is the what. <span className="text-tealink">L.I.N.K. is the how.</span>
        </p>
        <p className="text-lead mt-6 max-w-3xl text-navy">
          Together they cover every aspect of relationships, personal growth, development and
          accountability, with no gaps.
        </p>
      </Band>

      <Band tone="white">
        <Eyebrow>Presence over transactions</Eyebrow>
        <p className="text-h3 mt-2 max-w-3xl text-navy">In this room, you are known, not sold to.</p>
        <div className="mt-12 max-w-4xl">
          <PullQuote />
        </div>
      </Band>

      <Band tone="paper">
        <SectionHeading className="max-w-2xl">The framework and the practices.</SectionHeading>
        <ul className="mt-12 grid gap-5 md:grid-cols-2">
          {cards.map((card) => (
            <li key={card.href}>
              <Link
                href={card.href}
                className="group block h-full rounded-2xl border border-faint bg-white p-8 transition-colors hover:border-tealink/50 sm:p-9"
              >
                <p className="eyebrow text-tealink">{card.eyebrow}</p>
                <h3 className="text-h3 mt-3 text-navy">{card.title}</h3>
                <p className="prose-body mt-3 text-slate">{card.body}</p>
                <span className="mt-6 inline-flex font-semibold text-blue underline underline-offset-4">
                  Read more
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Band>
    </>
  );
}

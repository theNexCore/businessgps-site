import type { Metadata } from "next";
import Link from "next/link";
import { CTAPanel } from "@/components/CTAPanel";
import { FourSquares } from "@/components/FourSquares";
import { LinkUpdatesForm } from "@/components/LinkUpdatesForm";
import { Band, PageHero, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "L.I.N.K.",
  description:
    "Listen. Invest. Nurture. Kindle. A lived philosophy taught in BusinessGPS rooms since 2017 — the working muscle of everything we do.",
  alternates: { canonical: "/philosophy/link" },
};

/**
 * One section per practice: the short definition it has always carried, then a
 * paragraph on what it looks like in a room.
 *
 * Draft status: the four long paragraphs are awaiting Jim's voice check.
 */
const practices = [
  {
    initial: "L",
    rest: "isten.",
    bar: "bg-blue",
    ink: "text-blue",
    definition: "Growth starts with attention. You cannot invest in a person you haven't heard.",
    body: "In the room, this is the discipline of being fully present while someone else has the floor — no phone, no rehearsing your own answer, no waiting for your turn. It's harder than it sounds, because everything in a busy week argues against it. But every other practice depends on it: what you hear this week is what you'll know to give next week. A room that doesn't listen is just thirty people taking turns talking.",
  },
  {
    initial: "I",
    rest: "nvest.",
    bar: "bg-tealink",
    ink: "text-tealink",
    definition: "Time, experience, honest feedback — given before anything is asked in return.",
    body: "Investing is what listening becomes when you act on it. It looks like staying ten minutes after the close to answer someone's question, making the introduction nobody asked you for, telling a member the hard true thing instead of the easy kind one. There's no ledger and no scoreboard — which is exactly why it works. Rooms where everyone waits to be paid first stay poor.",
  },
  {
    initial: "N",
    rest: "urture.",
    bar: "bg-red",
    ink: "text-redink",
    definition: "Relationships are maintained on purpose. Consistency, not intensity.",
    body: "Most business relationships die of neglect, not conflict. Nurture is the unglamorous middle: showing up next week, and the week after, remembering what someone told you a month ago and asking how it went. One grand gesture builds nothing; fifty ordinary Thursdays build something nobody can take from you.",
  },
  {
    initial: "K",
    rest: "indle.",
    bar: "bg-navy",
    ink: "text-navy",
    definition: "Growth in someone else, deliberately sparked.",
    body: "Kindle is the practice that points outward. You see something in another member — a capability, an idea, a next step they haven't claimed yet — and you name it, push it, put wind behind it. It's the red arrow breaking through the ring. When a whole room practices this on each other, week after week, people leave bigger than they arrived. That's the point of everything else.",
  },
];

export default function LinkPage() {
  return (
    <>
      <PageHero
        eyebrow="How the whole thing works"
        title="L.I.N.K."
        lead="A lived philosophy taught in BusinessGPS rooms since 2017. It’s the working muscle of everything we do."
      />

      <Band tone="white">
        <p className="text-h3 max-w-3xl text-balance text-navy">
          L.I.N.K. is the how: how the Focus10 gets lived, week after week.
        </p>
        <div className="mt-12">
          <FourSquares size="large" caption={false} />
        </div>
      </Band>

      {/* One full-width row per practice, each with its colour as a 6px left bar. */}
      <Band tone="paper">
        <ol className="space-y-5">
          {practices.map((practice) => (
            <li key={practice.initial} className="relative overflow-hidden rounded-2xl bg-white">
              <span className={`absolute inset-y-0 left-0 w-1.5 ${practice.bar}`} aria-hidden="true" />
              <div className="grid gap-6 px-7 py-9 sm:grid-cols-[minmax(0,0.5fr)_minmax(0,1fr)] sm:gap-12 sm:px-10 sm:py-12">
                <h2 className="text-h2 text-navy">
                  <span className={`text-5xl font-extrabold sm:text-6xl ${practice.ink}`}>{practice.initial}</span>
                  {practice.rest}
                </h2>
                <div>
                  <p className="text-h4 text-navy">{practice.definition}</p>
                  <p className="prose-body mt-4 text-slate">{practice.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Band>

      <Band tone="white">
        <SectionHeading className="max-w-4xl">
          Why the L.I.N.K. philosophy is the most important part of BusinessGPS
        </SectionHeading>
        <p className="prose-body mt-7 max-w-3xl text-lg text-slate">
          L.I.N.K. is bigger than BusinessGPS. It&rsquo;s a life philosophy &mdash; a skill worth
          developing from early childhood to your last breath, and it will improve every
          relationship you have. Listen authentically. Invest the time to do it. Nurture the
          relationship. Kindle what matters from it, for them and for you. That&rsquo;s the whole
          thing. BusinessGPS is simply where it gets practiced every week.
        </p>
      </Band>

      {/* For people who want L.I.N.K. without a chapter within reach. */}
      <Band tone="paper">
        <p className="prose-body text-navy">
          Not close to a BusinessGPS chapter? (
          <Link href="/chapters" className="font-semibold text-blue underline underline-offset-4">
            See the chapter list here
          </Link>
          .) Still want to build better relationships? Leave your email and we&rsquo;ll send you
          L.I.N.K. updates.
        </p>
        <LinkUpdatesForm />
      </Band>

      <Band tone="white" top={false} bottom={false}>
        <CTAPanel
          heading="See it in the room."
          body="The practices only mean something in practice. Here is what a week and a month actually look like."
          primary={{ href: "/join", label: "Apply to be a member" }}
          secondary={{ href: "/in-practice", label: "In Practice" }}
        />
      </Band>
      <div className="h-16 bg-white md:h-24 lg:h-32" />
    </>
  );
}

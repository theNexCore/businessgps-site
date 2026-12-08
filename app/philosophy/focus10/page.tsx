import type { Metadata } from "next";
import Link from "next/link";
import { CTAPanel } from "@/components/CTAPanel";
import { Focus10Diagram } from "@/components/Focus10Diagram";
import { GrowthCycle } from "@/components/GrowthCycle";
import { Band, Eyebrow, PageHero, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "The Focus10",
  description:
    "The Focus10 is the blueprint for intentional growth. Nine elements plus you — Core, Expression and Influence, defined.",
  alternates: { canonical: "/philosophy/focus10" },
};

/**
 * Layer copy is taken straight off the supplied Focus10 artwork.
 */
const layers = [
  { name: "Core", body: "Protection, presence, well-being.", href: "#core", accent: "bg-tealink" },
  { name: "Expression", body: "Purpose, voice, consistency.", href: "#expression", accent: "bg-redink" },
  { name: "Influence", body: "Processes, associations, tracking.", href: "#influence", accent: "bg-blue" },
];

/**
 * The nine elements, grouped by category. Each category is coloured to match
 * its layer in the Focus10 diagram: Core teal, Expression red, Influence blue.
 */
const categories = [
  {
    id: "core",
    name: "Core",
    accent: "bg-tealink",
    rule: "border-tealink",
    tint: "bg-[#01A6C2]/[0.07]",
    intro:
      "Core is a category. It sits intentionally at the bottom. It holds Protection, Presence, and Well-being.",
    elements: [
      {
        name: "Protection.",
        body: "Protecting what matters. Your business, your finances, your family, your relationships. The truth is, it's all of them.",
      },
      {
        name: "Presence.",
        body: "Where you show up and where you're showing up. Physically and literally. And what you do while you're there. This means you as a person, and your activities, your business, and more.",
      },
      {
        name: "Well-being.",
        body: "The most diverse of the ten. Physical, mental, and spiritual health for you as a person, and everything that goes into it. But also the health of your business, and the health of your relationships.",
      },
    ],
    closer: null as string | null,
    quote: null as { text: string; who: string } | null,
  },
  {
    id: "expression",
    name: "Expression",
    accent: "bg-redink",
    rule: "border-redink",
    tint: "bg-[#FF0000]/[0.05]",
    intro:
      "Expression — the way, the how, and the why behind everything you do and say. From the way your brand looks to the way you communicate, and how.",
    elements: [
      {
        name: "Purpose.",
        body: "Your why. Why you do everything you do, and why you choose not to do certain things. All of it is driven by your purpose.",
      },
      {
        name: "Voice.",
        body: "How and what you say. Your brand identity, your communication style. It's the things you say, the things you don't, and everything in between.",
      },
      {
        name: "Consistency.",
        body: "How you do what you do. How you do anything is how you do everything. The Focus10 lets you see what's becoming consistent and what needs to be, by putting attention on it. That's how good habits get built, and bad ones get broken.",
      },
    ],
    closer:
      "Expression is how you make people feel, as both a person and a business — your clients, and the people around you.",
    quote: null as { text: string; who: string } | null,
  },
  {
    id: "influence",
    name: "Influence",
    accent: "bg-blue",
    rule: "border-blue",
    tint: "bg-[#005FFE]/[0.06]",
    intro:
      "Influence — what drives your choices, your decisions, your successes, and your failures.",
    quote: { text: "Leadership is influence — nothing more, nothing less.", who: "John Maxwell" },
    elements: [
      {
        name: "Processes.",
        body: "The things you do day in and day out, and how you do them. Your sales philosophy, your automation, the way you keep your calendar. Good processes lead to good results. Bad processes lead to bad results. No processes lead to no results. A critically important element.",
      },
      {
        name: "Associations.",
        body: "These are the people and the things that shift, shape, and drive you. Who you associate with, what you read, what you listen to, where you spend your time. Every one of them is a choice, and every one of them is shaping you whether you're paying attention or not.",
        inner: {
          text: "You are the average of the five people you spend the most time with.",
          who: "Jim Rohn",
        },
      },
      {
        name: "Tracking.",
        body: "You need to track what matters. For some people that's journaling. For others it's reviewing sales projections, or how many calls you made, how many people you connected with. It's a critical part of assessing and evolving, and it will be a direct influence on your growth.",
      },
    ],
    closer: null as string | null,
  },
];

export default function Focus10Page() {
  return (
    <>
      <PageHero
        eyebrow="The framework"
        title="The Focus10."
        lead="The Focus10 is a working system for intentional growth. What BusinessGPS does is put people around you to make it stick."
      />

      <Band tone="paper">
        <p className="text-h2 mx-auto max-w-3xl text-balance text-center text-navy">
          The Focus10 is the blueprint for intentional growth.
        </p>
        <div className="mt-12 flex justify-center">
          {/* The artwork is dark-field; the ring frames it rather than letting
              it float as a black square on the light panel. */}
          <div className="w-full max-w-[560px] overflow-hidden rounded-2xl ring-1 ring-navy/10">
            <Focus10Diagram />
          </div>
        </div>

        {/* The three layers, under the diagram. */}
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {layers.map((layer) => (
            <li key={layer.name}>
              <a
                href={layer.href}
                className="group flex h-full flex-col rounded-2xl border border-faint bg-white p-7 transition-colors hover:border-tealink/50"
              >
                <span className={`block h-1.5 w-12 rounded-full ${layer.accent}`} aria-hidden="true" />
                <h3 className="text-h4 mt-5 text-navy">{layer.name}</h3>
                <p className="mt-2 flex-1 text-base text-slate">{layer.body}</p>
                <span className="mt-5 font-semibold text-blue underline-offset-4 group-hover:underline">Read the {layer.name.toLowerCase()} elements</span>
              </a>
            </li>
          ))}
        </ul>
      </Band>

      <Band tone="white">
        <div className="max-w-3xl">
          <Eyebrow>Reading it</Eyebrow>
          <SectionHeading>You are the center.</SectionHeading>
          <p className="prose-body mt-6 text-slate">
            Everything in The Focus10 works outward from one person. The layers around the center
            are where growth happens.
          </p>
          <p className="prose-body mt-5 text-slate">
            Everything circles around you because all nine elements plus you &mdash; the ten
            &mdash; work together. None is more important than another. Except you.
          </p>
        </div>
      </Band>

      {/* Assess → Evolve → Grow → back to Assess. */}
      <Band tone="paper">
        <Eyebrow>The cycle</Eyebrow>
        <SectionHeading className="max-w-2xl">Assess. Evolve. Grow.</SectionHeading>
        <div className="mt-12">
          <GrowthCycle />
        </div>
      </Band>

      {/* The ten, defined. */}
      <Band tone="white">
        <Eyebrow>The ten, defined</Eyebrow>
        <SectionHeading className="max-w-3xl">Nine elements, and you.</SectionHeading>
        <p className="prose-body mt-7 max-w-3xl text-lg text-slate">
          Every one of these will read differently to you &mdash; based on where you are, where
          you&rsquo;ve been, and where you want to go.
        </p>

        <div className="mt-12 space-y-8">
          {categories.map((category) => (
            <section
              key={category.name}
              id={category.id}
              className={`overflow-hidden rounded-2xl border border-faint scroll-mt-40 ${category.tint}`}
            >
              <h3
                className={`px-7 py-4 text-xl font-extrabold uppercase tracking-[0.16em] text-white sm:px-9 ${category.accent}`}
              >
                {category.name}
              </h3>

              <div className="px-7 py-8 sm:px-9 sm:py-10">
                <p className="prose-body max-w-3xl text-lg text-slate">{category.intro}</p>

                {category.quote ? (
                  <figure className={`mt-7 max-w-2xl border-l-4 pl-6 ${category.rule}`}>
                    <blockquote>
                      <p className="text-balance text-xl font-extrabold leading-snug tracking-tight text-navy">
                        &ldquo;{category.quote.text}&rdquo;
                      </p>
                    </blockquote>
                    <figcaption className="mt-3 text-sm font-bold uppercase tracking-[0.14em] text-navy/60">
                      {category.quote.who}
                    </figcaption>
                  </figure>
                ) : null}

                <dl className="mt-9 space-y-8">
                  {category.elements.map((element) => (
                    <div key={element.name}>
                      <dt className="text-xl font-extrabold tracking-tight text-navy">
                        {element.name}
                      </dt>
                      {/* The pull-quote lives inside the <dd>: a <dl> may only
                          hold dt/dd pairs (optionally wrapped in a div). */}
                      <dd className="prose-body mt-2 max-w-3xl text-slate">
                        {element.body}
                        {"inner" in element && element.inner ? (
                        <figure className={`mt-5 max-w-2xl border-l-4 pl-6 ${category.rule}`}>
                          <blockquote>
                            <p className="text-balance text-lg font-extrabold leading-snug tracking-tight text-navy">
                              &ldquo;{element.inner.text}&rdquo;
                            </p>
                          </blockquote>
                          <figcaption className="mt-3 text-sm font-bold uppercase tracking-[0.14em] text-navy/60">
                            {element.inner.who}
                          </figcaption>
                        </figure>
                        ) : null}
                      </dd>
                    </div>
                  ))}
                </dl>

                {category.closer ? (
                  <p className="prose-body mt-9 max-w-3xl text-lg font-semibold text-navy">
                    {category.closer}
                  </p>
                ) : null}
              </div>
            </section>
          ))}
        </div>

        <p className="prose-body mt-10 max-w-3xl text-lg text-slate">
          That&rsquo;s nine elements. You at the center is the tenth. No fourth category.
        </p>
      </Band>

      {/* The architecture statement, then the V10 statement beneath it. */}
      <Band tone="paper">
        <p className="text-h2 max-w-4xl text-balance text-navy">
          Focus10 is the what. <span className="text-tealink">L.I.N.K. is the how.</span>
        </p>
        <p className="text-lead mt-6 max-w-3xl text-navy">
          Together they cover every aspect of relationships, personal growth, development and
          accountability, with no gaps. BusinessGPS is the room where it&rsquo;s practiced.
        </p>
        <p className="mt-10 max-w-3xl border-l-4 border-tealink pl-6 text-lg font-semibold text-navy">
          V10: We place the Focus10 as the framework. BusinessGPS is the environment. Link is what
          connects it all.
        </p>
        <p className="prose-body mt-8 text-slate">
          <Link href="/philosophy/link" className="font-semibold text-blue underline underline-offset-4">
            L.I.N.K. makes the whole thing work within the BusinessGPS framework.
          </Link>
        </p>
      </Band>

      <Band tone="white" bottom={false}>
        <CTAPanel
          heading="The framework only works in a room."
          body="Apply to be a member, or visit a chapter first. Visiting is free. Always."
          primary={{ href: "/join", label: "Apply to be a member" }}
          secondary={{ href: "/philosophy/link", label: "See L.I.N.K." }}
        />
      </Band>
      <div className="h-16 bg-white md:h-24 lg:h-32" />
    </>
  );
}

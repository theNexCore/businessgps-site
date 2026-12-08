import type { Metadata } from "next";
import { CompassPoint } from "@/components/BrandGeometry";
import { CTAPanel } from "@/components/CTAPanel";
import { MeetingBar } from "@/components/MeetingBar";
import { MeetingBlocks } from "@/components/MeetingBlocks";
import { MonthStructure } from "@/components/MonthStructure";
import { PhotoTile } from "@/components/PhotoTile";
import { Band, Eyebrow, PageHero, SectionHeading } from "@/components/ui";
import { TOTAL_MINUTES } from "@/data/meeting";
import { photoSets } from "@/data/photos";
import { legend as beyondTheMeeting } from "@/data/year";

export const metadata: Metadata = {
  title: "In Practice",
  description:
    "What it looks like in practice: the meeting and the month. Seventy minutes, hard stop, and the same weekly rhythm in every chapter.",
  alternates: { canonical: "/in-practice" },
};

const guestPoints = [
  "Nothing is asked of a guest.",
  "No pitch. No sales table.",
  "Visit two or three times.",
  "Unannounced is fine.",
];

export default function InPracticePage() {
  return (
    <>
      <PageHero
        eyebrow="In practice"
        title="What it looks like in practice."
        lead="One rhythm, every week, and a room that knows you. That’s how business owners and professionals keep growing into leaders."
      />

      {/* The summary block that replaced the two scroll buttons. */}
      <Band tone="white">
        <p className="text-h3 max-w-4xl text-balance text-navy">
          BusinessGPS is a structured weekly meeting designed to build authentic relationships and
          create intentional growth, leading to immeasurable results &mdash; both personally and
          professionally.
        </p>

        {/* The visual lays out the system; the quote lands it. */}
        <figure className="mt-12 max-w-3xl border-l-4 border-tealink pl-7 sm:pl-10">
          <blockquote>
            <p className="font-quote text-balance text-2xl leading-[1.4] text-navy sm:text-3xl">
              &ldquo;You do not rise to the level of your goals. You fall to the level of your
              systems.&rdquo;
            </p>
          </blockquote>
          <figcaption className="text-small mt-5 text-slate">James Clear</figcaption>
        </figure>
      </Band>

      {/* ---------- THE MEETING ---------- */}
      <Band tone="paper" id="the-meeting" className="scroll-mt-20">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <Eyebrow>The meeting &middot; before it starts</Eyebrow>
            <SectionHeading>Show up early.</SectionHeading>
            <p className="prose-body mt-6 text-slate">
              Doors open a half hour before. Coffee, conversation, no agenda. It is never required,
              and it is always worth it.
            </p>
          </div>
          <PhotoTile
            photo={photoSets.showUpEarly}
            className="aspect-[4/3] w-full rounded-2xl"
            sizes="(max-width: 1024px) 92vw, 560px"
          />
        </div>
      </Band>

      {/* The seventy minutes as one bar; the blocks open beside it. */}
      <Band tone="white">
        <Eyebrow>The meeting</Eyebrow>
        <SectionHeading className="max-w-2xl">Five blocks, in this order.</SectionHeading>

        <div className="mt-12 grid items-start gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            <MeetingBar />
            <p className="text-h4 mt-10 text-redink">{TOTAL_MINUTES} minutes. Then the room ends.</p>
          </div>
          <MeetingBlocks />
        </div>
      </Band>

      {/* Guest expectations */}
      <Band tone="navy">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)] lg:gap-16">
          <div>
            <SectionHeading tone="light">If you&rsquo;re visiting.</SectionHeading>
            <ul className="mt-9 space-y-5">
              {guestPoints.map((point) => (
                <li key={point} className="flex items-start gap-4">
                  <CompassPoint tone="teal" className="mt-2 shrink-0" />
                  <span className="text-lg font-semibold text-white">{point}</span>
                </li>
              ))}
            </ul>
            <p className="prose-body mt-9 text-slate-light">
              Visiting is free. Always. Come see the room, and come back until you know.
            </p>
          </div>
          <PhotoTile
            photo={photoSets.guestPanel}
            className="aspect-[4/3] w-full rounded-2xl"
            sizes="(max-width: 1024px) 92vw, 420px"
          />
        </div>
      </Band>

      {/* ---------- THE STRUCTURE ---------- */}
      <Band tone="white" id="the-structure" className="scroll-mt-20">
        <Eyebrow>The structure</Eyebrow>
        <SectionHeading className="max-w-3xl">The same month in every chapter.</SectionHeading>
        <p className="prose-body mt-6 text-slate">
          Every BusinessGPS chapter runs the same month, week by week. Any week is a good week to visit.
          Members are present every week. No exceptions. The same practices come back month after month,
          and the room grows together.
        </p>
        <div className="mt-12 max-w-3xl">
          <MonthStructure />
        </div>
      </Band>

      {/* Around the weekly rhythm. */}
      <Band tone="paper">
        <Eyebrow>Around the weekly rhythm</Eyebrow>
        <SectionHeading className="max-w-3xl">Beyond the weekly meeting.</SectionHeading>
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {beyondTheMeeting.map((item) => (
            <li key={item.kind} className="rounded-2xl border border-faint bg-white p-7">
              <span className="block h-1.5 w-12 rounded-full" style={{ backgroundColor: item.hex }} aria-hidden="true" />
              <h3 className="text-h4 mt-5 text-navy">{item.label}.</h3>
              <p className="mt-2 text-base text-slate">{item.detail}</p>
            </li>
          ))}
        </ul>
      </Band>

      {/* Closing statement */}
      <Band tone="white">
        <p className="text-h3 max-w-4xl text-balance text-navy">
          Lifelong relationships. Lifelong results. Do these things and it will change your life.
          That&rsquo;s a bold claim.{" "}
          <span className="text-tealink">
            It&rsquo;s also the one you&rsquo;ll be making once you&rsquo;re in the room. Just like
            everyone else does.
          </span>
        </p>
      </Band>

      <Band tone="white" top={false}>
        <CTAPanel
          heading="Find a room near you."
          body="Chapters meet weekly across St. Louis. Pick one, or tell us you'd like to start your own."
          primary={{ href: "/join", label: "Apply to be a member" }}
          secondary={{ href: "/chapters", label: "Find a chapter" }}
        />
      </Band>
    </>
  );
}

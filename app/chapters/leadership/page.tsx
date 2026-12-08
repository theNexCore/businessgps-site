import type { Metadata } from "next";
import { CTAPanel } from "@/components/CTAPanel";
import { Band, Eyebrow, PageHero, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "Chapter Leadership",
  description:
    "Every BusinessGPS chapter is led by its own members. Eight seats, each turning over yearly, with succession by nomination.",
  alternates: { canonical: "/chapters/leadership" },
};

const seats = [
  { name: "Chapter Lead", body: "Owns the room and the standard." },
  { name: "Onboarding Facilitator", body: "Every new member's first months in the room." },
  { name: "Chapter Coach", body: "Develops the members developing everyone else." },
  {
    name: "Growth Keeper",
    body: "Tracks referrals, results, and the numbers that can be counted.",
    detail:
      "Tracking is one of the ten focus areas — the framework itself insists results get counted. This seat owns referral results and the numbers that can be counted, in every chapter.",
  },
  {
    name: "Community Coordinator",
    body: "The giveback and the chapter's presence in its community.",
  },
  { name: "Welcome Crew Lead", body: "First faces at the door, plus two supporting members." },
  { name: "Keeper of the Clock", body: "Seventy minutes means seventy minutes." },
  { name: "Event Organizer", body: "The socials and the moments between meetings." },
];

export default function ChapterLeadershipPage() {
  return (
    <>
      <PageHero
        eyebrow="Chapter leadership"
        title="Run by members. On purpose."
        lead={<>Every chapter is led by its own members &mdash; roughly a third of a full chapter holds a leadership seat. No staff at the front of the room.</>}
      />

      <Band tone="white">
        <Eyebrow>The seats</Eyebrow>
        <SectionHeading className="max-w-2xl">Eight seats, one room.</SectionHeading>

        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {seats.map((seat) => (
            <li key={seat.name} className="rounded-2xl border border-faint bg-white p-7">
              <h2 className="text-h4 text-navy">{seat.name}</h2>
              <p className="mt-2 text-base leading-relaxed text-slate">{seat.body}</p>
              {"detail" in seat && seat.detail ? (
                <p className="text-small mt-4 border-l-2 border-tealink pl-4 text-slate">{seat.detail}</p>
              ) : null}
            </li>
          ))}
        </ol>
      </Band>

      <Band tone="paper">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <Eyebrow>Terms</Eyebrow>
            <SectionHeading>Every seat turns over.</SectionHeading>
          </div>
          <div>
            <p className="prose-body text-lg text-slate">
              Terms run the year. Every seat turns over yearly. Succession by nomination.
            </p>
            <p className="prose-body mt-6 text-lg text-slate">
              Leadership is development &mdash; holding a seat is one of the fastest ways to grow
              here.
            </p>
          </div>
        </div>
      </Band>

      <Band tone="white" bottom={false}>
        <CTAPanel
          heading="Want a seat one day?"
          body="Start by being in the room. Apply to be a member, or write to us about launching a chapter of your own."
          primary={{ href: "/join", label: "Apply to be a member" }}
          secondary={{ href: "/chapters#launch", label: "Launch a chapter" }}
        />
      </Band>
      <div className="h-16 bg-white md:h-24 lg:h-32" />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ChapterCard } from "@/components/ChapterCard";
import { Band, Button, Eyebrow, PageHero, SectionHeading } from "@/components/ui";
import { chapters } from "@/data/chapters";
import { chapterLeads } from "@/lib/members/queries";

export const metadata: Metadata = {
  title: "Chapters",
  description:
    "Find a BusinessGPS chapter, apply to be a member, or start one where you are. Chapters meet weekly in St. Louis.",
  alternates: { canonical: "/chapters" },
};

const steps = [
  { number: "1", name: "Tell us", body: "Email launch@ourbizgps.com or send the form." },
  { number: "2", name: "Train", body: "Sit inside a running chapter." },
  {
    number: "3",
    name: "Launch",
    body: "Launch at the start of a month with the full four- or five-week schedule in place.",
  },
];

// TODO: replace this mailto with a booking link when scheduling is set up.
const launchMailto = "mailto:launch@ourbizgps.com?subject=Starting%20a%20BusinessGPS%20chapter";

// Chapter leaders come from the Chapter Lead seat in the back office.
export const revalidate = 300;

async function leads(): Promise<Record<string, string>> {
  try {
    return await chapterLeads();
  } catch {
    return {};
  }
}

export default async function ChaptersPage() {
  const leaderBySeat = await leads();
  return (
    <>
      <PageHero
        eyebrow="Chapters"
        title="Find your room."
        lead="Chapters meet weekly. Thirty members max, one member per industry. Visiting is free. Always."
      >
        <p className="text-lead mt-4 font-semibold text-white">Members are present every week. No exceptions.</p>
      </PageHero>

      {/* Chapter grid */}
      <Band tone="white">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>Where we meet</Eyebrow>
            <SectionHeading className="max-w-2xl">St. Louis chapters.</SectionHeading>
          </div>
          <Link
            href="/chapters/leadership"
            className="inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4"
          >
            How chapters are led
          </Link>
        </div>

        <ul className="mt-12 grid gap-6 md:grid-cols-2">
          {chapters.map((chapter) => (
            <ChapterCard key={chapter.id} chapter={{ ...chapter, leaderName: leaderBySeat[chapter.id] ?? chapter.leaderName }} />
          ))}
        </ul>
      </Band>

      {/* Joining a forming chapter */}
      <Band tone="navy">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow tone="light">Joining a forming chapter</Eyebrow>
          <SectionHeading tone="light">Your spot is held. Your clock hasn&rsquo;t started.</SectionHeading>
          <p className="prose-body mx-auto mt-6 text-slate-light">
            When you join a chapter that&rsquo;s still forming, your membership fee covers your first month
            &mdash; and that month doesn&rsquo;t start until the chapter launches. Join today, and your first
            month is covered: the chapter launches at the start of a month, once five committed members
            are secured. Billing resumes the month after launch.
          </p>
          <p className="text-small mt-4 text-slate-light">
            No contract. No expiring term. Same $59.95 a month once you&rsquo;re live.
          </p>
        </div>
      </Band>

      {/* Launch a chapter */}
      <Band tone="paper" id="launch" className="scroll-mt-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-20">
          <div>
            <Eyebrow>Launch a chapter</Eyebrow>
            <SectionHeading>Start one where you are.</SectionHeading>
            <p className="prose-body mt-8 text-slate">
              Every chapter begins the same way: five committed members, a launch process that
              has been run before, and support from BusinessGPS leadership from the first
              conversation to the first meeting. Founders train inside an existing chapter first
              &mdash; you learn the room before you build one. Founders are members too: same seat,
              same price, same expectations.
            </p>
            <p className="prose-body mt-5 text-slate">
              A chapter launches at the beginning of a month, with that month&rsquo;s full four- or
              five-week schedule already built in, once five committed members are secured. Committed
              means present every week. No exceptions. Once a chapter launches, it keeps meeting, with
              no end date.
            </p>
            <Button href={launchMailto} variant="outline" external className="mt-9">
              Schedule a conversation
            </Button>
          </div>

          <ol className="h-fit space-y-4">
            {steps.map((step) => (
              <li key={step.number} className="flex gap-5 rounded-2xl border border-faint bg-white px-7 py-7">
                <span className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy text-lg font-extrabold text-white">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-h4 text-navy">{step.name}</h3>
                  <p className="prose-body mt-1 text-slate">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Band>
    </>
  );
}

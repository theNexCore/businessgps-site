import type { Metadata } from "next";
import Link from "next/link";
import { CompassMark } from "@/components/CompassMark";
import { GrowthLoop } from "@/components/GrowthLoop";
import { HistoryBand } from "@/components/HistoryBand";
import { IsntBox } from "@/components/IsntBox";
import { MeetingBar } from "@/components/MeetingBar";
import { MonthStructure } from "@/components/MonthStructure";
import { PriceBlock } from "@/components/PriceBlock";
import { PullQuote } from "@/components/PullQuote";
import { QuoteCards } from "@/components/QuoteCards";
import { SelfSelect } from "@/components/SelfSelect";
import { WhatAndHow } from "@/components/WhatAndHow";
import { Band, Button, Container, Eyebrow, SectionHeading } from "@/components/ui";
import { chapters } from "@/data/chapters";

export const metadata: Metadata = {
  title: "BusinessGPS — Come here to grow. On purpose.",
  description:
    "BusinessGPS is a long-term growth chapter in St. Louis for business owners and professionals. We build people. People build relationships. Relationships build business. Visiting is free.",
  alternates: { canonical: "/" },
};

const proof = ["Once a week", "70 minutes, hard stop", "30 members max", "1 member per industry"];

const audiences = [
  { title: "You own a business.", body: "Grow the person running it, and the business follows." },
  {
    title: "You work for someone else and want to build something of your own.",
    body: "Grow into a leader people trust, wherever you are now.",
  },
];

const asks = [
  {
    title: "Show up.",
    body: "Every week, same day, same time. Members are present every week. No exceptions. The room only works when it's whole.",
  },
  {
    title: "Come to grow.",
    body: "Personally and professionally. If you're finished growing, this isn't your room.",
  },
  {
    title: "Give something.",
    body: "Your attention, your experience, your feedback. Everyone has something to teach. Everyone has something to learn.",
  },
  {
    title: "Be worth the seat.",
    body: "One member per industry. Your category is protected — earn that.",
  },
];

const launchMailto = "mailto:launch@ourbizgps.com?subject=Starting%20a%20BusinessGPS%20chapter";

export default function HomePage() {
  const scheduled = chapters.filter((chapter) => chapter.day !== "TBD");

  return (
    <>
      {/* 1. Hero — flat navy, 7/5. */}
      <section className="on-navy bg-navy">
        <Container className="py-16 sm:py-20 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <Eyebrow tone="light">A weekly growth chapter &middot; St. Louis</Eyebrow>
              <h1 className="text-display max-w-3xl text-balance text-white">Come here to grow. On purpose.</h1>
              <p className="text-lead mt-6 max-w-2xl text-slate-light">
                For business owners, and for people who work for someone else and want to build something
                of their own. A long-term growth chapter, ongoing with no end date. You grow into a leader
                through trust, not pitching.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:gap-4">
                <Button href="/join" variant="red">
                  Apply to be a member
                </Button>
                <Button href="/visit" variant="ghost">
                  Visit free
                </Button>
              </div>
              <p className="text-small mt-5 text-slate-light">Visiting is free. Always.</p>
            </div>

            {/* Reserved for a photo of a current room (16:10, no overlay). Until
                one exists, the brand geometry holds the space — never stand-in people. */}
            <div className="relative lg:col-span-5">
              <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 opacity-30">
                <CompassMark part="full" />
              </span>
              <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-[24px] border border-white/10 bg-[#0a2459]">
                <span aria-hidden="true" className="h-[70%] opacity-90">
                  <CompassMark part="full" className="h-full w-auto" />
                </span>
              </div>
            </div>
          </div>

          <ul className="text-small mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-6 text-slate-light lg:mt-16">
            {proof.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-teal" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 2. This is not a networking group. */}
      <Band tone="paper">
        <h2 className="text-display max-w-4xl text-balance text-navy">This is not a networking group.</h2>
        <p className="text-lead mt-8 max-w-3xl text-navy">
          BusinessGPS is a long-term growth chapter for business people, ongoing with no end date.
          Whether you own a business or work for someone else and want to build something of your own,
          you grow into a leader week after week, not by pitching harder, but by building trust. Members
          are present every week. No exceptions. Here, people are known, not sold to.
        </p>
        <p className="prose-body mt-5 text-slate">
          Of course we network. But if you&rsquo;re looking for just a networking group, this
          isn&rsquo;t it. It&rsquo;s a launch pad for growth.
        </p>
        <ul className="mt-12 grid gap-5 md:grid-cols-2">
          {audiences.map((a) => (
            <li key={a.title}>
              <Link
                href="/what-it-is"
                className="group flex h-full flex-col rounded-2xl border border-faint bg-white p-7 transition-colors hover:border-tealink/50 sm:p-8"
              >
                <h3 className="text-h4 text-navy">{a.title}</h3>
                <p className="mt-3 flex-1 text-base text-slate">{a.body}</p>
                <span className="mt-6 font-semibold text-blue underline-offset-4 group-hover:underline">
                  What it is &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Band>

      {/* 3. Is BusinessGPS for you? */}
      <Band tone="white">
        <SelfSelect />
      </Band>

      {/* 4. What's asked of you. */}
      <Band tone="paper">
        <Eyebrow>What&rsquo;s asked of you</Eyebrow>
        <SectionHeading className="max-w-3xl">This room asks something of you.</SectionHeading>
        <p className="prose-body mt-6 text-slate">
          BusinessGPS is intentional. Structured. Protected. It works because every member agrees to the
          same things. If that reads like a filter, it is.
        </p>
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {asks.map((ask, i) => (
            <li key={ask.title} className="rounded-2xl border border-faint bg-white p-7">
              <p className="font-display text-sm font-bold tracking-[0.12em] text-tealink">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="text-h4 mt-3 text-navy">{ask.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-slate">{ask.body}</p>
            </li>
          ))}
        </ol>
        <p className="text-h3 mt-14 max-w-4xl text-balance text-navy">
          Do these things and it will change your life. That&rsquo;s a bold claim.{" "}
          <span className="text-tealink">
            It&rsquo;s also the one you&rsquo;ll be making once you&rsquo;re in the room. Just like everyone
            else does.
          </span>
        </p>
      </Band>

      {/* 5. The monthly rhythm. */}
      <Band tone="white">
        <Eyebrow>The structure</Eyebrow>
        <SectionHeading className="max-w-3xl">The same month in every chapter.</SectionHeading>
        <div className="mt-12">
          <MonthStructure layout="responsive" brief />
        </div>
        <Link
          href="/in-practice#the-structure"
          className="mt-10 inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4"
        >
          See the structure
        </Link>
      </Band>

      {/* 6. What and how. */}
      <Band tone="paper">
        <Eyebrow>How the whole thing works</Eyebrow>
        <SectionHeading className="mb-12 max-w-3xl">
          Focus10 is the what. L.I.N.K. is the how.
        </SectionHeading>
        <WhatAndHow />
      </Band>

      {/* 7. The growth loop. */}
      <Band tone="navy">
        <Eyebrow tone="light">Why BusinessGPS</Eyebrow>
        <SectionHeading tone="light" className="max-w-3xl">
          It&rsquo;s not just about you. It&rsquo;s about business.
        </SectionHeading>
        <p className="prose-body mt-6 text-slate-light">
          We call it BusinessGPS because everything in it is built to do three things: improve you, improve
          your business results, and challenge traditional thinking. Growth in one feeds the others.
        </p>
        <div className="mt-12">
          <GrowthLoop />
        </div>
      </Band>

      {/* 8. The meeting. */}
      <Band tone="white">
        <Eyebrow>How a meeting runs</Eyebrow>
        <SectionHeading className="max-w-2xl">Seventy minutes. Hard stop.</SectionHeading>
        <MeetingBar className="mt-12" />
        <Link
          href="/in-practice#the-meeting"
          className="mt-10 inline-flex min-h-11 items-center font-semibold text-blue underline underline-offset-4"
        >
          See the whole meeting
        </Link>
      </Band>

      {/* Referrals — the honest position. */}
      <Band tone="paper">
        <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-20">
          <div>
            <Eyebrow>Referrals</Eyebrow>
            <SectionHeading>We track referrals. We just don&rsquo;t demand them.</SectionHeading>
            <p className="prose-body mt-7 text-slate">
              Referrals matter, so we count them. Tracking is one of the ten focus areas, and a
              dedicated leadership seat &mdash; the Growth Keeper &mdash; owns it in every chapter.
              What no one can track is the growth that comes from being in the room: the partnership
              formed over coffee, the business that got better because the person running it did, the
              deal that closed eighteen months later. That part is attributed to your presence here
              &mdash; not to a referral slip.
            </p>
          </div>
          <div className="flex items-center">
            <PullQuote />
          </div>
        </div>
      </Band>

      {/* What this isn't. */}
      <Band tone="white">
        <IsntBox />
      </Band>

      {/* 9. Member voices. */}
      <Band tone="paper">
        <Eyebrow>Member voices</Eyebrow>
        <SectionHeading className="mb-12 max-w-2xl">People who were in the room.</SectionHeading>
        <QuoteCards />
      </Band>

      {/* Founder's statement. */}
      <Band tone="white">
        <figure className="mx-auto max-w-4xl text-center">
          <blockquote>
            <p className="font-quote text-balance text-2xl leading-[1.4] text-navy sm:text-3xl">
              &ldquo;I was uncomfortable being asked to bring referrals to people I wouldn&rsquo;t do
              business with myself. I couldn&rsquo;t do it. So I started BusinessGPS.&rdquo;
            </p>
          </blockquote>
          <figcaption className="text-small mt-8 text-slate">Jim Shelvy &middot; Founder</figcaption>
        </figure>
      </Band>

      {/* History. */}
      <Band tone="paper">
        <Eyebrow>Since 2017</Eyebrow>
        <SectionHeading className="mb-10 max-w-2xl">Ten years of rooms.</SectionHeading>
        <HistoryBand />
      </Band>

      {/* The price. */}
      <Band tone="white">
        <PriceBlock />
      </Band>

      {/* 10. Chapters and launching. */}
      <Band tone="paper">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col rounded-panel border border-faint bg-white p-8 sm:p-10">
            <Eyebrow>Chapters</Eyebrow>
            <h2 className="text-h3 text-navy">Find your room</h2>
            <ul className="mt-8 flex-1 divide-y divide-faint">
              {scheduled.map((chapter) => (
                <li key={chapter.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-4">
                  <div>
                    <p className="font-semibold text-navy">{chapter.name}</p>
                    <p className="text-small text-slate">
                      {chapter.day}, {chapter.time}
                    </p>
                  </div>
                  <Link
                    href={`/visit?chapter=${chapter.id}`}
                    className="inline-flex min-h-11 items-center font-semibold text-blue underline-offset-4 hover:underline"
                  >
                    Visit free
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/chapters" className="mt-6 font-semibold text-blue underline underline-offset-4">
              All chapters
            </Link>
          </div>

          <div className="flex flex-col rounded-panel border border-faint bg-white p-8 sm:p-10">
            <Eyebrow>Launch a chapter</Eyebrow>
            <h2 className="text-h3 text-navy">Start one where you are</h2>
            <p className="prose-body mt-6 flex-1 text-slate">
              A chapter launches at the beginning of a month, with that month&rsquo;s full four- or
              five-week schedule already built in, once five committed members are secured. Committed
              means present every week. No exceptions. Once a chapter launches, it keeps meeting, with no
              end date.
            </p>
            <div className="mt-8">
              <Button href={launchMailto} variant="outline" external>
                Schedule a conversation
              </Button>
            </div>
          </div>
        </div>
      </Band>

      {/* Final CTA. */}
      <section className="on-navy bg-navy">
        <Container className="py-16 text-center md:py-24">
          <h2 className="text-h2 mx-auto max-w-2xl text-balance text-white">
            Come see it. Visiting is free. Always.
          </h2>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <Button href="/join" variant="red">
              Apply to be a member
            </Button>
            <Button href="/visit" variant="ghost">
              Visit
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}

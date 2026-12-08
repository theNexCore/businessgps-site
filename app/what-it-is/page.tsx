import type { Metadata } from "next";
import { TealArc } from "@/components/BrandGeometry";
import { CompassAssembly } from "@/components/CompassAssembly";
import { CompassMark } from "@/components/CompassMark";
import { CTAPanel } from "@/components/CTAPanel";
import { HappensThere } from "@/components/HappensThere";
import { SelfSelect } from "@/components/SelfSelect";
import { Band, Eyebrow, PageHero, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "What It Is",
  description:
    "A structured weekly event where growth happens — up to thirty business owners and professionals, one per industry, seventy minutes, hard stop.",
  alternates: { canonical: "/what-it-is" },
};

const costs = [
  "$59.95 a month, month to month.",
  "Everything included — no processing fee, no initiation fee, all chapter materials provided.",
  "No contract, no renewal date, no expiring term.",
  "Visiting is free. Always.",
  "Come check it out two or three times. After that, you’re no longer visiting. You’re a friend.",
];

export default function WhatItIsPage() {
  return (
    <>
      <PageHero
        eyebrow="What it is"
        title="What it is (and what it is not)"
        lead={
          <>
            BusinessGPS is a structured weekly event where growth happens &mdash; personal and
            professional. People gather intentionally, to learn and to build real relationships.
          </>
        }
      >
        <p className="text-h3 mt-6 text-white">This is not a networking group.</p>
      </PageHero>

      {/* What a visitor actually walks into */}
      <Band tone="white">
        <SectionHeading className="max-w-3xl">What you walk into.</SectionHeading>
        <TealArc className="mt-5 w-40" />
        <div className="mt-10">
          <CompassAssembly
            core={<CompassMark part="core" />}
            markNoArrow={<CompassMark part="no-arrow" />}
            markWithArrow={<CompassMark part="full" />}
          />
        </div>
      </Band>

      {/* What happens there */}
      <Band tone="paper">
        <Eyebrow>What happens there</Eyebrow>
        {/* The mark sits in its own column beside the lines, never behind them,
            so it cannot interfere with the reveal or the text layer. */}
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.5fr)] lg:gap-16">
          <HappensThere />
          <CompassMark className="mx-auto hidden w-full max-w-[300px] opacity-10 lg:block" />
        </div>
      </Band>

      {/* Ongoing, with no end date. */}
      <Band tone="navy">
        <Eyebrow tone="light">Ongoing</Eyebrow>
        <SectionHeading tone="light" className="max-w-3xl">Growth with no finish line.</SectionHeading>
        <p className="text-lead mt-6 max-w-3xl text-slate-light">
          There&rsquo;s no term, no graduation and no end date. We keep building the way you show up,
          one honest week at a time, so you lead because people trust you, not because you pitched
          them.
        </p>
        <p className="text-lead mt-4 font-semibold text-white">Members are present every week. No exceptions.</p>
      </Band>

      {/* What it costs */}
      <Band tone="white">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-20">
          <div>
            <Eyebrow>What it costs</Eyebrow>
            <SectionHeading>
              can be measured. What you get can&rsquo;t be.
            </SectionHeading>
            <p className="mt-8 text-5xl font-extrabold leading-none tracking-tighter text-tealink sm:text-6xl">
              $59<span className="align-super text-2xl sm:text-3xl">95</span>
              <span className="ml-3 align-middle text-base font-bold uppercase tracking-[0.18em] text-navy/60">
                a month
              </span>
            </p>
          </div>
          <ul className="space-y-4">
            {costs.map((cost) => (
              <li key={cost} className="flex gap-3.5">
                <svg viewBox="0 0 24 24" className="mt-1 h-5 w-5 shrink-0" aria-hidden="true">
                  <path
                    d="M4 12.5l5 5L20 6.5"
                    fill="none"
                    stroke="#005FFE"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="prose-body text-slate">{cost}</span>
              </li>
            ))}
          </ul>
        </div>
      </Band>

      {/* Who it's for */}
      <Band tone="paper">
        <SelfSelect heading="Who it's for." />
      </Band>

      <Band tone="white" bottom={false}>
        <CTAPanel
          heading="Come see the room."
          body="Apply to be a member, or find a chapter and visit first. Visiting is free. Always."
          primary={{ href: "/join", label: "Apply to be a member" }}
          secondary={{ href: "/chapters", label: "Find a chapter" }}
        />
      </Band>
      <div className="h-16 bg-white md:h-24 lg:h-32" />
    </>
  );
}

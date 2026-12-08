import type { Metadata } from "next";
import Link from "next/link";
import { JoinForm } from "@/components/JoinForm";
import { SquareNote } from "@/components/SquareNote";
import { Band, PageHero } from "@/components/ui";

export const metadata: Metadata = {
  title: "Apply to be a member",
  description:
    "Membership is $59.95 a month, month to month, and every application is reviewed by chapter leadership. Visiting first is welcome — and free.",
  alternates: { canonical: "/join" },
};

/** The price card: sticky beside the form on desktop, a block above it on phones. */
function PriceCard() {
  return (
    <div className="rounded-panel border border-faint bg-paper p-7 sm:p-8">
      <p className="font-display text-4xl font-extrabold tracking-tight text-navy">
        $59.95 <span className="text-lg font-bold text-slate">a month</span>
      </p>
      <p className="text-small mt-1 text-slate">Month to month.</p>
      <ul className="mt-6 space-y-3 border-t border-faint pt-6 text-base text-navy">
        <li>Membership is continuous: month to month, with no term and no end date.</li>
        <li className="font-semibold">Members are present every week. No exceptions.</li>
      </ul>
      <p className="mt-6 border-t border-faint pt-6 text-base text-navy">
        Visiting first is welcome &mdash; and free.{" "}
        <Link href="/visit" className="font-semibold text-blue underline underline-offset-4">
          Register as a guest
        </Link>
      </p>
    </div>
  );
}

export default function JoinPage() {
  return (
    <>
      <PageHero
        eyebrow="Membership"
        title="Apply to be a member."
        lead={
          <>
            Membership is $59.95 a month, month to month, and every application is reviewed by chapter
            leadership. Membership is continuous: month to month, with no term and no end date. Visiting
            first is welcome &mdash; and free.
          </>
        }
      />

      <Band tone="white">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <aside className="lg:order-2 lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <PriceCard />
            </div>
          </aside>

          <div className="lg:order-1 lg:col-span-7">
            <JoinForm />

            <div className="mt-14 rounded-2xl border border-faint bg-wash p-7 sm:p-9">
              <h2 className="text-h4 text-navy">How payment works</h2>
              <div className="mt-4">
                <SquareNote />
              </div>
            </div>
          </div>
        </div>
      </Band>
    </>
  );
}

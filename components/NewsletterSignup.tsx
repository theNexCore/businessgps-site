import Link from "next/link";
import { NewsletterForm } from "./NewsletterForm";
import { Band, Eyebrow, SectionHeading } from "./ui";

const headline = "Get BusinessGPS This Week";
const subtext = "Chapter meetings, launches, and member news, straight to your inbox.";

function ConsentNote({ className }: { className: string }) {
  return (
    <p className={`mt-3 text-xs ${className}`}>
      By subscribing, you agree to receive emails from BusinessGPS. Unsubscribe anytime. See our{" "}
      <Link href="/privacy" className="underline underline-offset-4">
        Privacy Policy
      </Link>
      .
    </p>
  );
}

/** The short version, the "Stay in touch" column of the footer on every page. */
export function FooterNewsletter() {
  return (
    <section id="subscribe" aria-label="Newsletter" className="scroll-mt-24">
      <p className="text-small text-slate-light">{subtext}</p>
      <div className="mt-4">
        <NewsletterForm tone="navy" stacked />
        <ConsentNote className="text-slate-light" />
      </div>
    </section>
  );
}

/** The full version, closing the home page just above the footer. */
export function NewsletterBand() {
  return (
    <Band tone="paper">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <div>
          <Eyebrow>Newsletter</Eyebrow>
          <SectionHeading>{headline}</SectionHeading>
          <p className="prose-body mt-6 max-w-md text-lg text-slate">{subtext}</p>
        </div>
        <div>
          <NewsletterForm tone="light" />
          <ConsentNote className="text-slate" />
        </div>
      </div>
    </Band>
  );
}

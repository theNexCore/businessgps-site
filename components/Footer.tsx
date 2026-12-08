import Link from "next/link";
import { BizGPS } from "./Lockup";
import { FooterNewsletter } from "./NewsletterSignup";
import { SocialIcons } from "./SocialIcons";
import { contact, footerLinks } from "./nav-links";
import { Container } from "./ui";

/**
 * Midnight footer, four columns: the name and one line of positioning;
 * Explore; Visit; Stay in touch. Privacy, anti-spam and the members login sit
 * on the bottom row.
 *
 * The footer is dark, so the name is set as type rather than as the lockup
 * artwork — the lockup is never inverted. See lib/brand.ts.
 */

const heading = "eyebrow text-teal";
const link = "text-slate-light underline-offset-4 transition-colors hover:text-white hover:underline";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="on-navy bg-midnight text-slate-light">
      <Container className="py-16 lg:py-24">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-10">
          <div>
            <Link href="/" className="inline-flex rounded-md" aria-label="BusinessGPS, home">
              <BizGPS tone="light" className="text-3xl" />
            </Link>
            <p className="mt-5 max-w-xs text-base leading-relaxed text-slate-light">
              A long-term growth chapter for business owners and professionals. Ongoing, with no end
              date.
            </p>
            <p className="text-small mt-5 text-slate-light">
              BusinessGPS, a NexCore company. Powered by{" "}
              <a href="https://www.thenexcore.com" target="_blank" rel="noopener noreferrer" className={link}>
                NexCore
              </a>
              .
            </p>
          </div>

          <div>
            <h2 className={heading}>Explore</h2>
            <ul className="mt-5 space-y-3">
              {footerLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={link}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className={heading}>Visit</h2>
            <ul className="mt-5 space-y-3">
              <li>
                <a href={contact.mapHref} target="_blank" rel="noopener noreferrer" className={link}>
                  {contact.address}
                </a>
              </li>
              <li>
                <a href={contact.phoneHref} className="font-semibold text-white underline-offset-4 hover:underline">
                  {contact.phone}
                </a>
              </li>
              <li>
                <a href={contact.mapHref} target="_blank" rel="noopener noreferrer" className={link}>
                  Open in Google Maps
                </a>
              </li>
              <li>
                <a href="mailto:join@ourbizgps.com" className={link}>
                  join@ourbizgps.com
                </a>
              </li>
              <li>
                <a href="mailto:launch@ourbizgps.com" className={link}>
                  launch@ourbizgps.com
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className={heading}>Stay in touch</h2>
            <div className="mt-5">
              <FooterNewsletter />
            </div>
            <SocialIcons className="mt-6 text-white" />
          </div>
        </div>

        <div className="text-small mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {year} BusinessGPS. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/privacy" className={link}>
              Privacy Policy
            </Link>
            <Link href="/anti-spam" className={link}>
              Anti-Spam Policy
            </Link>
            <a href="/members" className={link}>
              Members login
            </a>
          </div>
        </div>
      </Container>
    </footer>
  );
}

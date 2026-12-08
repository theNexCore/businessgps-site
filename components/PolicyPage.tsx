import Link from "next/link";
import type { ReactNode } from "react";
import { Band, PageHero } from "./ui";

/** Shared shell for /privacy and /anti-spam, so the two stay in step. */

export const policyEffectiveDate = "November 2, 2026";

export function PolicyPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <PageHero
        eyebrow="Policies"
        title={title}
        lead={`Effective ${policyEffectiveDate}`}
      />

      <Band tone="white" width="narrow">
        <div className="space-y-12">{children}</div>
      </Band>
    </>
  );
}

export function PolicySection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-extrabold tracking-tight text-navy">{heading}</h2>
      <div className="prose-body mt-4 space-y-4 text-slate">{children}</div>
    </section>
  );
}

export function PolicyList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-6">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

const linkClass = "font-semibold text-blue underline underline-offset-4";

export function PolicyEmail() {
  return (
    <a href="mailto:join@ourbizgps.com" className={linkClass}>
      join@ourbizgps.com
    </a>
  );
}

export function PolicyLink({ href, children }: { href: string; children: ReactNode }) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={linkClass}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {children}
    </a>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";

export function Container({
  children,
  className = "",
  width = "default",
}: {
  children: ReactNode;
  className?: string;
  /** "narrow" is the reading width used by /join and /thanks. */
  width?: "default" | "narrow";
}) {
  const max = width === "narrow" ? "max-w-3xl" : "max-w-[1200px]";
  return <div className={`mx-auto w-full ${max} px-5 lg:px-8 ${className}`}>{children}</div>;
}

type ButtonProps = {
  href: string;
  children: ReactNode;
  /** red = primary action. ghost = secondary on navy. outline = secondary on light. */
  variant?: "red" | "ghost" | "outline";
  external?: boolean;
  className?: string;
};

// Sora 700, 16px. 52px tall and full width on phones, 48px and content-width from sm.
const buttonBase =
  "font-display inline-flex min-h-[52px] w-full items-center justify-center rounded-full px-7 text-base font-bold leading-none tracking-tight transition-colors sm:min-h-12 sm:w-auto";

const buttonVariants = {
  red: "bg-redink text-white hover:bg-[#b30000]",
  ghost: "border-2 border-white/40 text-white hover:border-white hover:bg-white/10",
  outline: "border-2 border-navy/25 text-navy hover:border-navy hover:bg-navy/5",
} as const;

export function Button({ href, children, variant = "red", external = false, className = "" }: ButtonProps) {
  const classes = `${buttonBase} ${buttonVariants[variant]} ${className}`;
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}

/**
 * The four-colour accent strip: blue / teal / red / navy.
 *
 * On a navy surface the fourth band would disappear, so `tone="light"` lifts it
 * to a paler navy and keeps the strip reading as four bands.
 */
export function AccentStrip({
  className = "",
  tone = "dark",
}: {
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <div className={`flex h-1.5 w-full overflow-hidden rounded-full ${className}`} aria-hidden="true">
      <span className="flex-1 bg-blue" />
      <span className="flex-1 bg-teal" />
      <span className="flex-1 bg-red" />
      <span className={`flex-1 ${tone === "light" ? "bg-[#4d7ac0]" : "bg-navy"}`} />
    </div>
  );
}

/** Small uppercase eyebrow above a section heading. Teal on navy, tealink on light. */
export function Eyebrow({ children, tone = "dark" }: { children: ReactNode; tone?: "dark" | "light" }) {
  return <p className={`eyebrow mb-4 ${tone === "light" ? "text-teal" : "text-tealink"}`}>{children}</p>;
}

export function SectionHeading({
  children,
  tone = "dark",
  className = "",
  as: Tag = "h2",
}: {
  children: ReactNode;
  tone?: "dark" | "light";
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <Tag
      className={`text-h2 text-balance ${
        tone === "light" ? "text-white" : "text-navy"
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

/** Rounded navy panel — flat navy, no gradient. */
export function NavyPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`on-navy relative overflow-hidden rounded-panel bg-navy ${className}`}>{children}</div>;
}

/**
 * The inner-page hero: flat navy, eyebrow in teal, H1 left-aligned, 96px of
 * vertical padding on desktop. No compass arc, no four-colour bar. `aside`
 * takes the optional right-hand column (a photo, a price card).
 */
export function PageHero({
  eyebrow,
  title,
  lead,
  children,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  const copy = (
    <div>
      <Eyebrow tone="light">{eyebrow}</Eyebrow>
      <h1 className="text-h1 max-w-4xl text-balance text-white">{title}</h1>
      {lead ? <p className="text-lead mt-6 max-w-2xl text-slate-light">{lead}</p> : null}
      {children}
    </div>
  );
  return (
    <section className="on-navy bg-navy">
      <Container className="py-16 sm:py-20 lg:py-24">
        {aside ? (
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">{copy}</div>
            <div className="lg:col-span-5">{aside}</div>
          </div>
        ) : (
          copy
        )}
      </Container>
    </section>
  );
}

/**
 * Vertical rhythm for a page section.
 *
 * `top`/`bottom` props rather than a `pt-0` override in className: a responsive
 * `sm:py-24` lives later in the stylesheet than a base `pt-0`, so the override
 * silently loses above the sm breakpoint.
 */
export function Section({
  children,
  className = "",
  id,
  top = true,
  bottom = true,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  top?: boolean;
  bottom?: boolean;
}) {
  const paddingTop = top ? "pt-16 md:pt-24 lg:pt-32" : "pt-0";
  const paddingBottom = bottom ? "pb-16 md:pb-24 lg:pb-32" : "pb-0";
  return (
    <section id={id} className={`${paddingTop} ${paddingBottom} ${className}`}>
      {children}
    </section>
  );
}

/**
 * A full-bleed section: the background colour runs edge to edge and the
 * content sits in the standard container. This replaces v1's floating rounded
 * colour boxes for major sections.
 */
export function Band({
  children,
  tone = "white",
  className = "",
  id,
  top = true,
  bottom = true,
  width = "default",
  backdrop,
}: {
  children: ReactNode;
  tone?: "white" | "paper" | "wash" | "navy" | "midnight";
  className?: string;
  id?: string;
  top?: boolean;
  bottom?: boolean;
  width?: "default" | "narrow";
  /** Renders at section level, behind the container — for full-bleed art. */
  backdrop?: ReactNode;
}) {
  const tones = {
    white: "bg-white",
    paper: "bg-paper",
    wash: "bg-wash",
    navy: "on-navy bg-navy text-white",
    midnight: "on-navy bg-midnight text-white",
  } as const;

  // 64px mobile, 96px tablet, 128px desktop.
  const paddingTop = top ? "pt-16 md:pt-24 lg:pt-32" : "pt-0";
  const paddingBottom = bottom ? "pb-16 md:pb-24 lg:pb-32" : "pb-0";

  return (
    <section
      id={id}
      className={`relative overflow-hidden ${tones[tone]} ${paddingTop} ${paddingBottom} ${className}`}
    >
      {backdrop}
      <Container width={width} className="relative z-10">
        {children}
      </Container>
    </section>
  );
}

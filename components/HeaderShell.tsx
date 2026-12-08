"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { navLinks, type NavItem } from "./nav-links";

/**
 * The sticky header: one row, 72px (64px on phones). Lockup left, the five nav
 * items centred, Members and the red Apply pill on the right. A faint bottom
 * border appears once the page scrolls.
 *
 * The lockup is composed from the two real assets — compass and wordmark —
 * each scaled proportionally and nothing else. It always sits on white: the
 * mobile sheet opens below the bar, so the lockup is never put on navy.
 *
 * The markup arrives as strings from the server component: the SVGs are read
 * off disk, which cannot happen across the client boundary.
 */

type Lockup = {
  compassSvg: string;
  wordmarkSvg: string;
  compassAspect: number;
  wordmarkAspect: number;
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function Chevron({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M5 8.5 12 15.5 19 8.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function NavRow({ pathname }: { pathname: string }) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  return (
    <nav aria-label="Main" className="hidden flex-1 justify-center lg:flex">
      <ul className="flex items-center gap-7 xl:gap-9">
        {navLinks.map((item: NavItem) => {
          const active = isActive(pathname, item.href);
          const open = openMenu === item.href;
          const linkClass =
            "inline-flex min-h-11 items-center whitespace-nowrap text-[0.95rem] font-semibold tracking-tight transition-colors hover:text-blue " +
            (active ? "text-blue" : "text-navy");

          if (!item.children) {
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            );
          }

          return (
            <li
              key={item.href}
              className="relative"
              onMouseEnter={() => setOpenMenu(item.href)}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <div className="flex items-center gap-1">
                <Link href={item.href} aria-current={active ? "page" : undefined} className={linkClass}>
                  {item.label}
                </Link>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={item.label + " submenu"}
                  onClick={() => setOpenMenu(open ? null : item.href)}
                  className="flex h-11 w-6 items-center justify-center text-slate transition-colors hover:text-blue"
                >
                  <Chevron />
                </button>
              </div>

              {open ? (
                <div className="absolute left-1/2 top-full z-50 w-60 -translate-x-1/2 pt-1">
                  <ul className="overflow-hidden rounded-2xl border border-faint bg-white py-2 shadow-lg">
                    {item.children.map((child) => (
                      <li key={child.href + child.label}>
                        <Link
                          href={child.href}
                          className="block px-5 py-3 text-[0.95rem] font-semibold tracking-tight text-navy transition-colors hover:bg-paper hover:text-blue"
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function MobileMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);

  // Close on navigation. Adjusting state during render rather than in an
  // effect avoids a cascading re-render.
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    if (open) window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-faint text-navy lg:hidden"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          {open ? (
            <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </svg>
      </button>

      {open ? (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="on-navy fixed inset-x-0 bottom-0 top-16 z-50 flex flex-col overflow-y-auto bg-navy px-5 pb-8 pt-6 lg:hidden"
        >
          <ul className="flex-1 divide-y divide-white/10">
            {navLinks.map((item) => (
              <li key={item.href} className="py-2">
                <Link
                  href={item.href}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className="font-display block py-2 text-2xl font-bold tracking-tight text-white"
                >
                  {item.label}
                </Link>
                {item.children ? (
                  <ul className="mb-2 ml-1 space-y-1 border-l-2 border-teal/50 pl-4">
                    {item.children
                      .filter((child) => child.href !== item.href)
                      .map((child) => (
                        <li key={child.href + child.label}>
                          <Link href={child.href} className="block py-2 text-lg font-medium text-slate-light">
                            {child.label}
                          </Link>
                        </li>
                      ))}
                  </ul>
                ) : null}
              </li>
            ))}
            <li className="py-2">
              <a href="/members" className="block py-2 text-lg font-medium text-slate-light">
                Members login
              </a>
            </li>
          </ul>

          <div className="mt-8 grid gap-3">
            <Link
              href="/visit"
              className="font-display flex min-h-[52px] items-center justify-center rounded-full border-2 border-white/50 text-base font-bold text-white"
            >
              Visit free
            </Link>
            <Link
              href="/join"
              className="font-display flex min-h-[52px] items-center justify-center rounded-full bg-redink text-base font-bold text-white"
            >
              Apply to be a member
            </Link>
          </div>
        </nav>
      ) : null}
    </>
  );
}

export function HeaderShell({ lockup }: { lockup: Lockup }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 4);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      className={
        "sticky top-0 z-50 border-b bg-white transition-colors " + (scrolled ? "border-faint" : "border-transparent")
      }
    >
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-4 px-5 lg:h-[72px] lg:gap-8 lg:px-8">
        {/* Lockup: 32px tall on phones, 40px from lg. */}
        <Link href="/" aria-label="BusinessGPS, home" className="inline-flex shrink-0 rounded-md">
          <span className="flex items-center gap-2 lg:gap-2.5">
            <span
              aria-hidden="true"
              className="block h-8 shrink-0 lg:h-10"
              style={{ aspectRatio: String(lockup.compassAspect) }}
              dangerouslySetInnerHTML={{ __html: lockup.compassSvg }}
            />
            <span
              aria-hidden="true"
              className="block h-[17px] shrink-0 lg:h-[22px]"
              style={{ aspectRatio: String(lockup.wordmarkAspect) }}
              dangerouslySetInnerHTML={{ __html: lockup.wordmarkSvg }}
            />
          </span>
        </Link>

        <NavRow pathname={pathname} />

        <div className="ml-auto flex items-center gap-3 lg:ml-0 lg:gap-6">
          {/* Logged-in members go straight in; everyone else is sent to log in first. */}
          <a
            href="/members"
            className="hidden min-h-11 items-center text-[0.95rem] font-semibold text-navy transition-colors hover:text-blue lg:inline-flex"
          >
            Members
          </a>
          <Link
            href="/join"
            className="font-display inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-redink px-5 text-[0.95rem] font-bold text-white transition-colors hover:bg-[#b30000] lg:px-6"
          >
            Apply
          </Link>
          <MobileMenu pathname={pathname} />
        </div>
      </div>
    </header>
  );
}

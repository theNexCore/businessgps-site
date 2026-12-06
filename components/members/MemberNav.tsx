"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

type ViewMode = "admin" | "leader" | "member";

export function MemberNav({ leader, admin }: { leader: boolean; admin?: boolean }) {
  const path = usePathname();
  const [view, setView] = useState<ViewMode>("admin");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bgps-nav-view") as ViewMode | null;
      if (saved === "member" || saved === "leader" || saved === "admin") setView(saved);
    } catch {}
  }, []);

  function cycleView() {
    // admin cycles: admin → leader → member → admin
    // leader (non-admin) cycles: leader → member → leader
    let next: ViewMode;
    if (admin) {
      next = view === "admin" ? "leader" : view === "leader" ? "member" : "admin";
    } else {
      next = view === "member" ? "leader" : "member";
    }
    setView(next);
    try { localStorage.setItem("bgps-nav-view", next); } catch {}
  }

  const showLeader = leader && view !== "member";
  const showAdmin = admin && view === "admin";

  const buttonLabel = admin
    ? view === "admin" ? "Leader view" : view === "leader" ? "Member view" : "Admin view"
    : view === "member" ? "Leader view" : "Member view";

  const items = [
    { href: "/members", label: "Home" },
    { href: "/members/chapter", label: "My Chapter" },
    { href: "/members/referrals", label: "Referrals & Wins" },
    { href: "/members/materials", label: "Materials" },
    { href: "/members/calendar", label: "Calendar & Training" },
    { href: "/members/profile", label: "Profile" },
    ...(showLeader
      ? [
          { href: "/members/lead/check-in", label: "Check-In" },
          { href: "/members/lead", label: "Leadership" },
        ]
      : []),
  ];

  return (
    <nav aria-label="Member back office" className="-mx-1 flex gap-1 overflow-x-auto pb-1">
      {items.map((i) => {
        const active = i.href === "/members" || i.href === "/members/lead" ? path === i.href : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              active ? "bg-white text-navy" : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            {i.label}
          </Link>
        );
      })}
      {leader && (
        <button
          onClick={cycleView}
          className="ml-2 whitespace-nowrap rounded-full border border-white/30 px-4 py-2 text-xs font-bold text-white/60 transition-colors hover:border-white/60 hover:text-white/90"
        >
          {buttonLabel}
        </button>
      )}
    </nav>
  );
}

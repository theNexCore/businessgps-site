"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

type ViewMode = "admin" | "leader" | "member";

const VIEW_LABELS: Record<ViewMode, string> = {
  admin: "Admin view",
  leader: "Leader view",
  member: "Member view",
};

export function MemberNav({ leader, admin }: { leader: boolean; admin?: boolean }) {
  const path = usePathname();
  const defaultView: ViewMode = admin ? "admin" : "leader";
  const [view, setView] = useState<ViewMode>(defaultView);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bgps-nav-view") as ViewMode | null;
      if (saved === "member" || saved === "leader" || (admin && saved === "admin")) setView(saved);
    } catch {}
  }, [admin]);

  function switchView(next: ViewMode) {
    setView(next);
    try { localStorage.setItem("bgps-nav-view", next); } catch {}
  }

  const showLeader = leader && view !== "member";

  const items = [
    { href: "/members", label: "Home" },
    { href: "/members/chapter", label: "My Chapter" },
    { href: "/members/feed", label: "Chapter Feed" },
    { href: "/members/referrals", label: "Referrals & Wins" },
    { href: "/members/materials", label: "Resources" },
    { href: "/members/calendar", label: "Calendar & Training" },
    { href: "/members/archive", label: "Archive" },
    { href: "/members/profile", label: "Profile" },
    ...(showLeader
      ? [
          { href: "/members/lead/check-in", label: "Check-In" },
          { href: "/members/lead", label: "Leadership" },
        ]
      : []),
  ];

  const options: ViewMode[] = admin ? ["admin", "leader", "member"] : ["leader", "member"];

  return (
    <nav aria-label="Member back office" className="-mx-1 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map((i) => {
        const active = i.href === "/members" || i.href === "/members/lead" ? path === i.href : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              active ? "bg-white text-navy" : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            {i.label}
          </Link>
        );
      })}
      {leader && (
        <div className="relative ml-2 shrink-0">
          <select
            value={view}
            onChange={(e) => switchView(e.target.value as ViewMode)}
            aria-label="Switch view"
            className="cursor-pointer appearance-none rounded-full border border-white/30 bg-transparent py-1.5 pl-3 pr-7 text-xs font-bold text-white/70 transition-colors hover:border-white/60 hover:text-white focus:outline-none"
          >
            {options.map((v) => (
              <option key={v} value={v} className="bg-navy text-white">
                {VIEW_LABELS[v]}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/50">▾</span>
        </div>
      )}
    </nav>
  );
}

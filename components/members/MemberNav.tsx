"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

export function MemberNav({ leader }: { leader: boolean }) {
  const path = usePathname();
  const [memberView, setMemberView] = useState(false);

  // Persist toggle across page loads
  useEffect(() => {
    try { setMemberView(localStorage.getItem("bgps-member-view") === "1"); } catch {}
  }, []);

  function toggleView() {
    const next = !memberView;
    setMemberView(next);
    try { localStorage.setItem("bgps-member-view", next ? "1" : "0"); } catch {}
  }

  const showLeader = leader && !memberView;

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
          onClick={toggleView}
          className="ml-2 whitespace-nowrap rounded-full border border-white/30 px-4 py-2 text-xs font-bold text-white/60 transition-colors hover:border-white/60 hover:text-white/90"
        >
          {memberView ? "Leader view" : "Member view"}
        </button>
      )}
    </nav>
  );
}

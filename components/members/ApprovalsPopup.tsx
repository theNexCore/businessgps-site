"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export function ApprovalsPopup({ count }: { count: number }) {
  const [open, setOpen] = useState(true);
  const path = usePathname();
  if (!open || path === "/members/lead") return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="appr-title" className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4">
      <div className="w-full max-w-md rounded-[var(--radius-panel)] bg-white p-8 text-center shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-redink">Waiting on you</p>
        <h2 id="appr-title" className="mt-2 text-2xl font-extrabold tracking-tight text-navy">{count} approval{count > 1 ? "s" : ""} waiting</h2>
        <p className="mt-3 text-navy/75">Leadership added someone to a chapter, asked to deactivate someone, or a new account is waiting.</p>
        <Link href="/members/lead" onClick={() => setOpen(false)} className="mt-6 block rounded-full bg-navy px-6 py-3 font-bold text-white hover:bg-blue">Review now</Link>
        <button onClick={() => setOpen(false)} className="mt-3 text-sm font-bold text-navy/60 hover:text-navy">Later</button>
      </div>
    </div>
  );
}

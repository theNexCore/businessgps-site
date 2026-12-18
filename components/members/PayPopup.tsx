"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export function PayPopup({ status }: { status: "past due" | "not set up" }) {
  const [open, setOpen] = useState(true);
  const path = usePathname();
  if (!open || path.startsWith("/members/profile")) return null;
  const pastDue = status === "past due";
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="pay-title" className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4">
      <div className="w-full max-w-md rounded-[var(--radius-panel)] bg-white p-8 text-center shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-redink">{pastDue ? "Payment due" : "Membership not started"}</p>
        <h2 id="pay-title" className="mt-2 text-2xl font-extrabold tracking-tight text-navy">
          {pastDue ? "Your membership is past due" : "Start your membership"}
        </h2>
        <p className="mt-3 text-navy/75">
          {pastDue
            ? "Your last paid month has run out. Add your card to pay now and renew automatically each month."
            : "Add your card to activate your membership. It renews automatically each month."}
        </p>
        <Link href="/members/profile" className="mt-6 block rounded-full bg-redink px-6 py-3 font-bold text-white hover:bg-[#b30000]">
          {pastDue ? "Pay now" : "Add my card"}
        </Link>
        <button onClick={() => setOpen(false)} className="mt-3 text-sm font-bold text-navy/60 hover:text-navy">Remind me later</button>
      </div>
    </div>
  );
}

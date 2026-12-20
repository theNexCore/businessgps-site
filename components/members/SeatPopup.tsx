"use client";

import { useState, type ReactNode } from "react";
import { acknowledgeSeat } from "@/lib/members/member-actions";

export function SeatPopup({ seat, children }: { seat: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="seat-title" className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/70 p-4">
      <div className="my-8 w-full max-w-lg rounded-[var(--radius-panel)] bg-white p-8 shadow-2xl">
        <p className="text-center text-xs font-bold uppercase tracking-[0.18em] text-redink">Your new leadership role</p>
        <h2 id="seat-title" className="mt-2 text-center text-2xl font-extrabold tracking-tight text-navy">You’re the {seat.split(" + ").join(" and the ")}</h2>
        <div className="mt-5">{children}</div>
        <p className="mt-4 text-sm text-navy/60">You can always find this on your Home page under My duties as a leader.</p>
        <form action={async (f) => { await acknowledgeSeat(f); setOpen(false); }}>
          <input type="hidden" name="seat" value={seat} />
          <button className="mt-6 block w-full rounded-full bg-redink px-6 py-3 font-bold text-white hover:bg-[#b30000]">I understand my role</button>
        </form>
      </div>
    </div>
  );
}

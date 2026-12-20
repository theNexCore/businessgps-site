"use client";

import { useState } from "react";
import { chooseSpotlightFormat } from "@/lib/members/member-actions";

export function SpotlightPopup({ when, format, formats }: { when: string; format: string | null; formats: readonly string[] }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="spot-title" className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4">
      <div className="w-full max-w-md rounded-[var(--radius-panel)] bg-white p-8 text-center shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-redink">You’re in the spotlight</p>
        <h2 id="spot-title" className="mt-2 text-2xl font-extrabold tracking-tight text-navy">Your spotlight is {when}</h2>
        <p className="mt-3 text-navy/75">You’ll have about 8 to 10 minutes. {format ? "Your format:" : "Pick how you’d like to do it:"}</p>
        <form action={async (f) => { await chooseSpotlightFormat(f); setOpen(false); }} className="mt-4 space-y-2 text-left">
          {formats.map((x) => (
            <label key={x} className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-faint px-4 py-3 font-bold text-navy has-[:checked]:border-navy">
              <input type="radio" name="format" value={x} defaultChecked={x === format} required />
              {x}
            </label>
          ))}
          <button className="mt-4 block w-full rounded-full bg-navy px-6 py-3 text-center font-bold text-white hover:bg-blue">{format ? "Keep this format" : "Save my choice"}</button>
        </form>
        <button onClick={() => setOpen(false)} className="mt-3 text-sm font-bold text-navy/60 hover:text-navy">Remind me later</button>
      </div>
    </div>
  );
}

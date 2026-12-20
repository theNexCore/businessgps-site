"use client";

import { useState } from "react";

/** A video that pops up at every login while it's running. Closing hides it until the next visit. */
export function VideoPopup({ title, src }: { title: string; src: string }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="video-title" className="fixed inset-0 z-50 flex items-center justify-center bg-navy/80 p-4">
      <div className="w-full max-w-3xl rounded-[var(--radius-panel)] bg-white p-5 shadow-2xl sm:p-7">
        <div className="mb-3 flex items-start justify-between gap-4">
          <h2 id="video-title" className="text-xl font-extrabold tracking-tight text-navy">{title}</h2>
          <button onClick={() => setOpen(false)} aria-label="Close" className="rounded-full px-3 py-1 text-2xl font-bold leading-none text-navy/60 hover:text-navy">×</button>
        </div>
        <video src={src} controls autoPlay playsInline className="w-full rounded-2xl bg-black" />
        <button onClick={() => setOpen(false)} className="mt-4 block w-full rounded-full bg-navy px-6 py-3 font-bold text-white hover:bg-blue">Close</button>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type Item = { id: number; kind: string; name: string; body: string; reply: boolean };
const LABEL: Record<string, string> = { win: "Win", question: "Question for the group", announcement: "Announcement" };

export function FeedPopup({ items, chapter }: { items: Item[]; chapter: string }) {
  const [open, setOpen] = useState(true);
  const path = usePathname();
  if (!open || path === "/members/feed") return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="feed-title" className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4">
      <div className="w-full max-w-md rounded-[var(--radius-panel)] bg-white p-7 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-redink">{chapter}</p>
        <h2 id="feed-title" className="mt-2 text-2xl font-extrabold tracking-tight text-navy">New in your Chapter Feed</h2>
        <ul className="mt-4 space-y-3">
          {items.map((i) => (
            <li key={i.id} className="rounded-xl bg-wash px-4 py-3 text-sm">
              <p className="font-bold text-navy">{i.name} <span className="font-semibold text-navy/55">· {i.reply ? "replied" : LABEL[i.kind] ?? i.kind}</span></p>
              <p className="mt-1 line-clamp-3 text-navy/80">{i.body}</p>
            </li>
          ))}
        </ul>
        <Link href="/members/feed" onClick={() => setOpen(false)} className="mt-6 block rounded-full bg-navy px-6 py-3 text-center font-bold text-white hover:bg-blue">Open the feed</Link>
        <button onClick={() => setOpen(false)} className="mt-3 w-full text-sm font-bold text-navy/60 hover:text-navy">Later</button>
      </div>
    </div>
  );
}

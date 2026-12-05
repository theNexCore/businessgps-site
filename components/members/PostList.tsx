import type { Post } from "@/lib/members/db";
import { fmtDate } from "./fields";

const kindLabel = { announcement: "Announcement", event: "Special Event", giveback: "Giveback", news: "What’s Happening" } as const;
const kindColor = { announcement: "bg-blue", event: "bg-redink", giveback: "bg-tealink", news: "bg-navy" } as const;

export function PostList({ items, empty = "Nothing posted yet." }: { items: Post[]; empty?: string }) {
  if (!items.length) return <p className="text-navy/60">{empty}</p>;
  return (
    <ul className="space-y-4">
      {items.map((p) => (
        <li key={p.id} className="rounded-2xl bg-wash p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white ${kindColor[p.kind]}`}>{kindLabel[p.kind]}</span>
            {p.pinned && <span className="text-xs font-bold text-navy/60">Pinned</span>}
            {p.event_on && <span className="text-sm font-bold text-navy">{fmtDate(p.event_on, { weekday: "long", month: "long", day: "numeric" })}</span>}
            {!p.chapter_id && <span className="text-xs font-semibold text-navy/50">All chapters</span>}
          </div>
          <h3 className="mt-2 text-lg font-bold text-navy">{p.title}</h3>
          <p className="mt-1 whitespace-pre-line text-navy/80">{p.body}</p>
          {(p.location || p.link) && (
            <p className="mt-2 text-sm text-navy/70">
              {p.location}
              {p.location && p.link ? " · " : ""}
              {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer" className="font-bold text-blue hover:underline">Details</a>}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

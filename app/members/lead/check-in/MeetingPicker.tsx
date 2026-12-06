"use client";

import { useRouter } from "next/navigation";

export function MeetingPicker({
  meetings,
  selected,
}: {
  meetings: { id: number; meets_on: string; title: string }[];
  selected: number;
}) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-3">
      <label htmlFor="meeting-pick" className="text-sm font-bold text-navy/60 whitespace-nowrap">
        Meeting date
      </label>
      <select
        id="meeting-pick"
        value={selected}
        onChange={(e) => router.push(`/members/lead/check-in?m=${e.target.value}`)}
        className="rounded-xl border border-faint bg-white px-4 py-2 text-sm font-bold text-navy focus:outline-none focus:ring-2 focus:ring-blue/40"
      >
        {meetings.map((x) => (
          <option key={x.id} value={x.id}>
            {new Date(x.meets_on + "T12:00:00Z").toLocaleDateString("en-US", {
              weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
            })}
            {x.title ? ` · ${x.title}` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}

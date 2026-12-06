"use client";

import { useState } from "react";
import type { ChapterMeeting as Meeting } from "@/lib/members/queries";

type View = "calendar" | "schedule";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function isoToLocal(dateStr: string) {
  // meets_on is YYYY-MM-DD; parse as local
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function ChapterCalendar({ meetings }: { meetings: Meeting[] }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [view, setView] = useState<View>("calendar");
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-indexed

  const meetingMap = new Map<string, Meeting[]>();
  for (const m of meetings) {
    const key = m.meets_on.slice(0, 10);
    if (!meetingMap.has(key)) meetingMap.set(key, []);
    meetingMap.get(key)!.push(m);
  }

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  // Build calendar grid
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const pad = (n: number) => String(n).padStart(2, "0");
  const monthKey = `${year}-${pad(month + 1)}`;

  // Schedule view: show only meetings in this month, sorted
  const schedMeetings = meetings
    .filter(m => m.meets_on.startsWith(monthKey))
    .sort((a, b) => a.meets_on.localeCompare(b.meets_on));

  const fmtDay = (dateStr: string) => {
    const d = isoToLocal(dateStr);
    return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  };

  return (
    <div className="rounded-2xl border border-faint bg-white overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-faint">
        <div className="flex items-center gap-3">
          <button onClick={prevMonth} className="rounded-full p-1.5 hover:bg-wash transition-colors" aria-label="Previous month">
            <svg className="w-4 h-4 text-navy/60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h3 className="text-base font-bold text-navy min-w-[11rem] text-center">
            {MONTHS[month]} {year}
          </h3>
          <button onClick={nextMonth} className="rounded-full p-1.5 hover:bg-wash transition-colors" aria-label="Next month">
            <svg className="w-4 h-4 text-navy/60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        <div className="flex gap-1 rounded-full border border-faint p-0.5">
          {(["calendar", "schedule"] as View[]).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors capitalize ${
                view === v ? "bg-navy text-white" : "text-navy/60 hover:text-navy"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "calendar" ? (
        <div className="p-4">
          {/* Day headers */}
          <div className="grid grid-cols-7 mb-1">
            {DAYS.map(d => (
              <div key={d} className="text-center text-[11px] font-bold uppercase tracking-wider text-navy/40 py-1">{d}</div>
            ))}
          </div>
          {/* Grid */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (!day) return <div key={`e${i}`} />;
              const key = `${monthKey}-${pad(day)}`;
              const dayMeetings = meetingMap.get(key) ?? [];
              const isToday = new Date(year, month, day).toDateString() === today.toDateString();
              return (
                <div
                  key={key}
                  className={`relative min-h-[3.5rem] rounded-xl p-1.5 transition-colors ${
                    isToday ? "bg-navy text-white" : dayMeetings.length ? "bg-blue/5 hover:bg-blue/10" : "hover:bg-wash"
                  }`}
                >
                  <span className={`block text-right text-xs font-bold ${isToday ? "text-white" : "text-navy/70"}`}>{day}</span>
                  {dayMeetings.map((m, mi) => (
                    <div key={mi} className={`mt-0.5 rounded px-1 py-0.5 text-[10px] font-semibold leading-tight truncate ${
                      isToday
                        ? "bg-white/20 text-white"
                        : m.cancelled
                          ? "bg-redink text-white"
                          : "bg-blue text-white"
                    }`}>
                      {m.cancelled ? "No Meeting" : m.title}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-faint">
          {schedMeetings.length === 0 ? (
            <p className="px-5 py-6 text-sm text-navy/50">No meetings this month.</p>
          ) : schedMeetings.map(m => (
            <div key={m.id} className={`flex gap-4 px-5 py-4 ${m.cancelled ? "opacity-70" : ""}`}>
              <div className="shrink-0 w-14 text-center">
                <p className={`text-xs font-bold uppercase tracking-wide ${m.cancelled ? "text-redink" : "text-blue"}`}>
                  {isoToLocal(m.meets_on).toLocaleDateString("en-US", { month: "short" })}
                </p>
                <p className="text-2xl font-bold text-navy leading-none">
                  {isoToLocal(m.meets_on).getDate()}
                </p>
                <p className="text-[11px] text-navy/50">
                  {isoToLocal(m.meets_on).toLocaleDateString("en-US", { weekday: "short" })}
                </p>
              </div>
              <div className="min-w-0 pt-1">
                <p className={`font-bold ${m.cancelled ? "text-redink" : "text-navy"}`}>
                  {m.cancelled ? "No Meeting" : m.title}
                </p>
                {!m.cancelled && m.location && <p className="text-sm text-navy/60 mt-0.5">{m.location}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

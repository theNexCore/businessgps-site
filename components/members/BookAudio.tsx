"use client";

import { useState } from "react";

function fmtDuration(secs: number | null | undefined): string {
  if (!secs) return "";
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Our book summary as audio: the member picks a man's or a woman's voice. */
export function BookAudio({ male, female, maleDuration, femaleDuration, femaleName = "Ava" }: {
  male: number | null;
  female: number | null;
  maleDuration?: number | null;
  femaleDuration?: number | null;
  femaleName?: string;
}) {
  const [pick, setPick] = useState<"male" | "female">(male ? "male" : "female");
  const id = pick === "male" ? male : female;
  const dur = pick === "male" ? maleDuration : femaleDuration;
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-navy">
          Listen to our summary{dur ? <span className="ml-1.5 font-normal text-navy/60">{fmtDuration(dur)}</span> : null}
        </p>
        {male && female && (
          <div className="flex gap-1 rounded-full bg-wash p-1 text-xs font-bold">
            {(["male", "female"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setPick(k)}
                className={`rounded-full px-3 py-1.5 ${pick === k ? "bg-navy text-white" : "text-navy"}`}>
                {k === "male" ? "Jesse" : femaleName}
              </button>
            ))}
          </div>
        )}
      </div>
      {id && <audio key={id} controls preload="none" src={`/members/files/${id}`} className="mt-2 w-full" />}
      <p className="mt-2 flex flex-wrap gap-4 text-sm font-bold">
        {male && <a href={`/members/files/${male}?download`} className="text-blue hover:underline">Download (Jesse)</a>}
        {female && <a href={`/members/files/${female}?download`} className="text-blue hover:underline">Download ({femaleName})</a>}
      </p>
    </div>
  );
}

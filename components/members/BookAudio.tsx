"use client";

import { useState } from "react";

/** Our book summary as audio: the member picks a man's or a woman's voice. */
export function BookAudio({ male, female }: { male: number | null; female: number | null }) {
  const [pick, setPick] = useState<"male" | "female">(male ? "male" : "female");
  const id = pick === "male" ? male : female;
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-navy">Listen to our summary</p>
        {male && female && (
          <div className="flex gap-1 rounded-full bg-wash p-1 text-xs font-bold">
            {(["male", "female"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setPick(k)}
                className={`rounded-full px-3 py-1.5 ${pick === k ? "bg-navy text-white" : "text-navy"}`}>
                {k === "male" ? "Man’s voice" : "Woman’s voice"}
              </button>
            ))}
          </div>
        )}
      </div>
      {id && <audio key={id} controls preload="none" src={`/members/files/${id}`} className="mt-2 w-full" />}
      <p className="mt-2 flex flex-wrap gap-4 text-sm font-bold">
        {male && <a href={`/members/files/${male}?download`} className="text-blue hover:underline">Download (man’s voice)</a>}
        {female && <a href={`/members/files/${female}?download`} className="text-blue hover:underline">Download (woman’s voice)</a>}
      </p>
    </div>
  );
}

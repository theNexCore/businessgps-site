"use client";

import { useState } from "react";
import { Field, Select, ordinal } from "./fields";

type Guest = { id: number; name: string; visits: number; flagged: boolean };

/** New guest or returning guest: two clear choices, each showing only what it needs. */
export function GuestFields({ guests, members, limit }: { guests: Guest[]; members: { id: number; name: string }[]; limit: number }) {
  const [mode, setMode] = useState<"new" | "returning">("new");
  const btn = (m: "new" | "returning", label: string) => (
    <button
      type="button"
      onClick={() => setMode(m)}
      aria-pressed={mode === m}
      className={`flex-1 rounded-full px-4 py-2.5 text-sm font-bold ${mode === m ? "bg-navy text-white" : "border-2 border-faint text-navy hover:border-navy"}`}
    >
      {label}
    </button>
  );
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {btn("new", "1st meeting")}
        {btn("returning", "2nd meeting or more")}
      </div>
      {mode === "returning" ? (
        guests.length ? (
          <Select label="Which guest?" name="guest" defaultValue="" required>
            <option value="" disabled>Pick the guest</option>
            {guests.map((g) => (
              <option key={g.id} value={g.id}>{g.name} · {ordinal(g.visits + 1)} meeting{g.visits + 1 >= limit ? " ⚠ time for the membership talk" : ""}</option>
            ))}
          </Select>
        ) : (
          <p className="rounded-xl bg-wash px-4 py-3 text-sm text-navy/70">No returning guests yet. Use “1st meeting”.</p>
        )
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" name="name" required />
            <Field label="Business" name="business" />
            <Field label="Email" name="email" type="email" />
            <Field label="Phone" name="phone" type="tel" />
          </div>
          <Select label="Invited by" name="invited_by" defaultValue="">
            <option value="">Nobody / walked in</option>
            {members.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </>
      )}
    </div>
  );
}

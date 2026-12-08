"use client";

import { useState } from "react";
import { SEATS } from "@/lib/members/seats";

type Tier = "all" | "leaders" | "seats";

/**
 * Three-tier audience picker for file uploads.
 * - Everyone: audience=["all"]
 * - Leaders only: audience=["leaders"]
 * - Specific roles: one checkbox per seat; Chapter Lead always sees everything
 *   automatically (via canSeeMaterial), so it's pre-checked and disabled.
 */
export function AudiencePicker() {
  const [tier, setTier] = useState<Tier>("all");
  const [checked, setChecked] = useState<Set<string>>(new Set(["Chapter Lead"]));

  function toggle(name: string) {
    if (name === "Chapter Lead") return; // always included
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  return (
    <div className="space-y-3">
      {/* Tier selector */}
      <div className="flex flex-wrap gap-5 text-sm font-semibold">
        <label className="flex items-center gap-2">
          <input type="radio" name="audience_tier" value="all" checked={tier === "all"} onChange={() => setTier("all")} />
          Every member
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="audience_tier" value="leaders" checked={tier === "leaders"} onChange={() => setTier("leaders")} />
          Leaders only
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="audience_tier" value="seats" checked={tier === "seats"} onChange={() => setTier("seats")} />
          Specific roles
        </label>
      </div>

      {/* Hidden inputs for the server action */}
      {tier === "all" && <input type="hidden" name="audience" value="all" />}
      {tier === "leaders" && <input type="hidden" name="audience" value="leaders" />}
      {tier === "seats" && (
        <>
          {/* Seat checkboxes */}
          <div className="grid gap-2 sm:grid-cols-2 rounded-xl border border-faint bg-faint/30 p-4">
            <p className="col-span-full mb-1 text-xs font-bold uppercase tracking-wide text-navy/50">Who sees this file</p>
            {SEATS.map((s) => {
              const isLead = s.name === "Chapter Lead";
              const on = checked.has(s.name);
              return (
                <label key={s.name} className={`flex items-center gap-2 text-sm ${isLead ? "text-navy/50" : "cursor-pointer text-navy"}`}>
                  <input
                    type="checkbox"
                    name="audience"
                    value={s.name}
                    checked={on}
                    disabled={isLead}
                    onChange={() => toggle(s.name)}
                  />
                  {s.name}
                  {isLead && <span className="text-xs text-navy/40">(always)</span>}
                </label>
              );
            })}
          </div>
          {/* Warn if nothing selected besides Chapter Lead */}
          {checked.size <= 1 && (
            <p className="text-xs font-semibold text-redink">Select at least one role in addition to Chapter Lead.</p>
          )}
        </>
      )}
    </div>
  );
}

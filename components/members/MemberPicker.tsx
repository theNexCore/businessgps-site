"use client";

import { useState } from "react";
import { inputClass } from "./fields";

export type PickerMember = { id: number; name: string; business: string | null; industry: string | null; chapter: string };

/** Type a name, business or industry; pick from the matches. Posts the member id as `name`. */
export function MemberPicker({ members, name = "member", label = "Member", initial }: { members: PickerMember[]; name?: string; label?: string; initial?: number }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<PickerMember | null>(members.find((m) => m.id === initial) ?? null);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = words.length
    ? members.filter((m) => {
        const hay = `${m.name} ${m.business ?? ""} ${m.industry ?? ""} ${m.chapter}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      }).slice(0, 8)
    : [];

  return (
    <div>
      <label className="text-sm font-semibold text-navy">{label}</label>
      <input type="hidden" name={name} value={picked?.id ?? ""} />
      {picked ? (
        <div className={`${inputClass} flex items-center justify-between gap-3`}>
          <span><span className="font-bold">{picked.name}</span>{picked.business ? <span className="text-navy/60"> · {picked.business}</span> : null}</span>
          <button type="button" onClick={() => { setPicked(null); setQ(""); }} className="text-xs font-bold text-blue hover:underline">Change</button>
        </div>
      ) : (
        <>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, business or industry"
            aria-label={`${label}: search`}
            className={inputClass}
            autoComplete="off"
          />
          {words.length > 0 && (
            <ul className="mt-1 divide-y divide-faint overflow-hidden rounded-xl border border-faint bg-white text-sm shadow-sm">
              {matches.length ? matches.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => setPicked(m)} className="w-full px-4 py-2.5 text-left hover:bg-wash">
                    <span className="font-bold">{m.name}</span>
                    <span className="text-navy/60">{[m.business, m.industry, m.chapter].filter(Boolean).map((x) => ` · ${x}`).join("")}</span>
                  </button>
                </li>
              )) : <li className="px-4 py-2.5 text-navy/60">No member matches that.</li>}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export type DirectoryMember = PickerMember & { email: string; phone: string | null; photo_url?: string | null };

/** Every BusinessGPS member, grouped by industry, to find who to refer to. */
export function IndustryDirectory({ members: everyone, myChapter }: { members: DirectoryMember[]; myChapter: number[] }) {
  const [q, setQ] = useState("");
  const [mine, setMine] = useState(true);
  const members = mine ? everyone.filter((m) => myChapter.includes(m.id)) : everyone;
  const [industry, setIndustry] = useState<string | null>(null);
  const key = (m: DirectoryMember) => m.industry?.trim() || "Other";
  const industries = [...new Set(members.map(key))].sort((a, b) => (a === "Other" ? 1 : b === "Other" ? -1 : a.localeCompare(b)));
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = members.filter((m) => (!industry || key(m) === industry) &&
    words.every((w) => `${m.name} ${m.business ?? ""} ${m.industry ?? ""}`.toLowerCase().includes(w)));
  const groups = industries.map((i) => [i, shown.filter((m) => key(m) === i)] as const).filter(([, ms]) => ms.length);

  return (
    <div>
      <div className="mb-3 flex gap-2">
        {([[true, "My chapter"], [false, "Search our entire network"]] as const).map(([v, l]) => (
          <button key={l} type="button" onClick={() => { setMine(v); setIndustry(null); }}
            className={`rounded-full px-4 py-2 text-sm font-bold ${mine === v ? "bg-navy text-white" : "border-2 border-faint text-navy hover:border-navy"}`}>
            {l}
          </button>
        ))}
      </div>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by industry (e.g. insurance, roofing)"
        aria-label="Search members by industry" className={inputClass} autoComplete="off" />
      <div className="mt-3 flex flex-wrap gap-2">
        {industries.map((i) => (
          <button key={i} type="button" onClick={() => setIndustry(industry === i ? null : i)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${industry === i ? "bg-navy text-white" : "border border-faint text-navy hover:border-navy"}`}>
            {i}
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-5">
        {groups.length ? groups.map(([i, ms]) => (
          <div key={i}>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue">{i}</p>
            <ul className="mt-1 divide-y divide-faint">
              {ms.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="flex items-center gap-3">
                    {m.photo_url ? (
                      <img src={m.photo_url} alt={m.name} className="h-9 w-9 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy/10 text-sm font-bold text-navy/40">{m.name[0]}</span>
                    )}
                    <span>
                      <span className="font-bold">{m.name}</span>{m.business ? <span className="text-navy/70"> · {m.business}</span> : null}
                      <span className="block text-navy/55">{m.chapter}{m.phone ? <> · <a href={`tel:${m.phone}`} className="hover:underline">{m.phone}</a></> : null} · <a href={`mailto:${m.email}`} className="hover:underline">{m.email}</a></span>
                    </span>
                  </span>
                  <a href={`/members/referrals?tab=give&to=${m.id}#send`} className="rounded-full bg-redink px-4 py-2 text-xs font-bold text-white hover:bg-[#b30000]">Send a referral</a>
                </li>
              ))}
            </ul>
          </div>
        )) : <p className="text-sm text-navy/60">No member matches that.</p>}
      </div>
    </div>
  );
}

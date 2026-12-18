"use client";

import { useState, type ReactNode } from "react";

export type ReadingPanel = { key: string; label: string; node: ReactNode };

export function ReadingPicker({ panels }: { panels: ReadingPanel[] }) {
  const [key, setKey] = useState(panels[0]?.key ?? "");
  const current = panels.find((p) => p.key === key) ?? panels[0];

  return (
    <section className="rounded-[var(--radius-panel)] border border-faint bg-white p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold tracking-tight text-navy">Recommended Reading</h2>
        <label className="flex items-center gap-2 text-sm font-bold text-navy">
          <span className="sr-only">Choose a month</span>
          <select value={key} onChange={(e) => setKey(e.target.value)}
            className="rounded-full border-2 border-navy/20 bg-white px-4 py-2 text-sm font-bold text-navy hover:border-navy">
            {panels.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-5">{current?.node}</div>
    </section>
  );
}

"use client";

import { useState } from "react";
import { uploadReferenceDoc } from "@/lib/members/leader-actions";

/** Drop the whole folder of expectation sheets and role descriptions at once; each file is sorted by its name. */
export function ReferenceDocsUpload() {
  const [lines, setLines] = useState<{ text: string; ok: boolean }[]>([]);
  const [busy, setBusy] = useState(false);

  async function go(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setLines([]);
    for (const f of Array.from(files)) {
      const fd = new FormData();
      fd.set("file", f);
      try {
        const r = await uploadReferenceDoc(fd);
        setLines((l) => [...l, { text: r.ok ?? r.error ?? f.name, ok: !!r.ok }]);
      } catch {
        setLines((l) => [...l, { text: `${f.name}: upload failed`, ok: false }]);
      }
    }
    setBusy(false);
  }

  return (
    <div className="space-y-3 py-3">
      <p className="text-sm text-navy/65">Select all the files at once: Member Expectations, General Leadership Expectations and the “Role N - Seat” descriptions. Each one lands in its place under Materials. Uploading again replaces it.</p>
      <label className={`inline-block cursor-pointer rounded-full px-5 py-2.5 text-sm font-bold text-white ${busy ? "bg-navy/50" : "bg-navy hover:bg-blue"}`}>
        {busy ? "Uploading…" : "Choose files"}
        <input type="file" multiple accept=".pdf" className="sr-only" disabled={busy} onChange={(e) => go(e.target.files)} />
      </label>
      {lines.length > 0 && (
        <ul className="space-y-1 text-sm">
          {lines.map((l, i) => <li key={i} className={l.ok ? "text-tealink" : "font-bold text-redink"}>{l.ok ? "✓" : "!"} {l.text}</li>)}
        </ul>
      )}
    </div>
  );
}

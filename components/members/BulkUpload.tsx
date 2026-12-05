"use client";

import { useState } from "react";
import { uploadSmart } from "@/lib/members/leader-actions";

/** Drop a month of files at once; each is placed by its file name. */
export function BulkUpload() {
  const [rows, setRows] = useState<{ name: string; result: string; ok: boolean }[]>([]);
  const [busy, setBusy] = useState(false);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setRows([]);
    for (const f of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", f);
      const r = await uploadSmart(fd);
      setRows((x) => [...x, { name: f.name, result: r.ok ?? r.error ?? "", ok: !!r.ok }]);
    }
    setBusy(false);
  }

  return (
    <div>
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-navy/25 bg-wash px-6 py-8 text-center hover:border-blue">
        <span className="font-bold text-navy">{busy ? "Uploading…" : "Choose files to upload"}</span>
        <span className="mt-1 text-sm text-navy/60">Pick a whole month at once. Each file goes to the right week by its name.</span>
        <input type="file" multiple accept=".pdf,.mp3,.m4a,.docx,.pptx" className="sr-only" disabled={busy} onChange={(e) => onFiles(e.target.files)} />
      </label>
      {rows.length > 0 && (
        <ul className="mt-4 divide-y divide-faint text-sm">
          {rows.map((r) => (
            <li key={r.name} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="font-semibold">{r.name}</span>
              <span className={r.ok ? "text-tealink" : "font-bold text-redink"}>{r.result}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

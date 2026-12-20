"use client";

import { useState } from "react";
import { uploadReferenceDoc } from "@/lib/members/leader-actions";

/** Admins: add a document to Resources and pick where it goes. Uploading into a filled spot makes a new version. */
export function ResourceUpload({ seats }: { seats: string[] }) {
  const [section, setSection] = useState("ref-general");
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      action={async (f) => { setBusy(true); setMsg(null); try { setMsg(await uploadReferenceDoc(f)); } finally { setBusy(false); } }}
      className="grid gap-3 sm:grid-cols-2"
    >
      <label className="text-sm font-bold text-navy">Section
        <select name="section" value={section} onChange={(e) => setSection(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-faint px-3 py-2">
          <option value="ref-general">General docs (flyers and more)</option>
          <option value="spotlight-teaser">Spotlight format and prep materials</option>
          <option value="ref-member">Expectations · Member Expectations</option>
          <option value="ref-leadership">Expectations · General Leadership Expectations</option>
          {seats.map((s) => <option key={s} value={`ref-role:${s}`}>Leadership role · {s}</option>)}
        </select>
      </label>
      {section === "ref-general" && (
        <label className="text-sm font-bold text-navy">Title <span className="font-normal text-navy/55">(optional)</span>
          <input name="title" className="mt-1 w-full rounded-xl border-2 border-faint px-3 py-2" placeholder="Uses the file name if blank" />
        </label>
      )}
      <input name="file" type="file" accept=".pdf,.docx,.pptx,.xlsx,image/*" required className="text-sm sm:col-span-2" />
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={busy} className="rounded-full bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-blue disabled:opacity-50">{busy ? "Uploading…" : "Upload"}</button>
        {msg && <p className={`text-sm font-bold ${msg.ok ? "text-tealink" : "text-redink"}`}>{msg.ok ?? msg.error}</p>}
      </div>
    </form>
  );
}

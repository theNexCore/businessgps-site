"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { registerSlotBlob } from "@/lib/members/leader-actions";

/** Uploads a Plan-a-month file (up to 20 MB) straight to storage, then files it in its slot. */
export function SlotUpload({ fields, filled }: { fields: Record<string, string | number>; filled: boolean }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { setMsg({ error: "That file is over 20 MB." }); return; }
    setMsg(null); setPct(0);
    try {
      const blob = await upload(`materials/${file.name}`, file, {
        access: "private", handleUploadUrl: "/members/upload", onUploadProgress: (p) => setPct(Math.round(p.percentage)),
      });
      const res = await registerSlotBlob({
        url: blob.url, filename: file.name, slot: String(fields.slot), month: String(fields.month),
        week: fields.week ? Number(fields.week) : null, book: fields.book ? Number(fields.book) : null,
      });
      setMsg(res);
      if (res.ok) { setFile(null); router.refresh(); }
    } catch (err) {
      setMsg({ error: err instanceof Error ? err.message : "Upload failed." });
    } finally { setPct(null); }
  }

  return (
    <form onSubmit={go} className="flex flex-wrap items-center gap-2">
      <input type="file" accept=".pdf,.docx,.pptx" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="min-w-0 flex-1 text-sm" />
      <button disabled={pct !== null} className={`rounded-full px-4 py-2 text-sm font-bold ${filled ? "border-2 border-navy/20 text-navy hover:border-navy" : "bg-navy text-white hover:bg-blue"} disabled:opacity-50`}>
        {pct !== null ? `${pct}%` : filled ? "Replace" : "Upload"}
      </button>
      {msg && <span className={`w-full text-xs font-bold ${msg.ok ? "text-tealink" : "text-redink"}`}>{msg.ok ?? msg.error}</span>}
    </form>
  );
}

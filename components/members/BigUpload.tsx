"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";
import { registerBlobUpload } from "@/lib/members/leader-actions";
import { inputClass } from "./fields";

/** Uploads big files (book audio, up to 200 MB) straight to private storage, with progress. */
export function BigUpload({ bookMonth, label = "Upload audio", accept = ".mp3,.m4a,.wav,.aac" }: { bookMonth?: string; label?: string; accept?: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [pct, setPct] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);

  async function go() {
    if (!file) return;
    setMsg(null); setPct(0);
    try {
      const blob = await upload(`materials/${file.name}`, file, {
        access: "private",
        handleUploadUrl: "/members/upload",
        multipart: file.size > 20 * 1024 * 1024,
        onUploadProgress: (p) => setPct(Math.round(p.percentage)),
      });
      const res = await registerBlobUpload({ url: blob.url, filename: file.name, title: title || file.name.replace(/\.[^.]+$/, ""), audience: "all", bookMonth });
      setMsg(res);
      if (res.ok) { setFile(null); setTitle(""); }
    } catch (e) {
      setMsg({ error: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setPct(null);
    }
  }

  return (
    <div className="space-y-3">
      <input type="file" accept={accept} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className={inputClass} />
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" className={inputClass} />
      <button type="button" onClick={go} disabled={!file || pct !== null}
        className="rounded-full bg-navy px-6 py-3 text-sm font-bold text-white hover:bg-blue disabled:opacity-50">
        {pct !== null ? `Uploading ${pct}%` : label}
      </button>
      {msg?.ok && <p className="rounded-xl bg-teal/10 px-4 py-2.5 text-sm font-semibold text-tealink">{msg.ok}</p>}
      {msg?.error && <p className="rounded-xl bg-red/10 px-4 py-2.5 text-sm font-semibold text-redink">{msg.error}</p>}
    </div>
  );
}

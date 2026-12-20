"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";
import { registerPopupVideo } from "@/lib/members/leader-actions";
import { inputClass } from "./fields";

/** Admins: upload a video that pops up at every login between two dates, then moves to Archived videos. */
export function VideoUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [starts, setStarts] = useState("");
  const [ends, setEnds] = useState("");
  const [pct, setPct] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);

  async function go() {
    if (!file || !starts || !ends) { setMsg({ error: "Choose a video and both dates." }); return; }
    setMsg(null); setPct(0);
    try {
      const blob = await upload(`videos/${file.name}`, file, {
        access: "private", handleUploadUrl: "/members/upload", multipart: file.size > 20 * 1024 * 1024,
        onUploadProgress: (p) => setPct(Math.round(p.percentage)),
      });
      const res = await registerPopupVideo({ url: blob.url, filename: file.name, title, starts, ends });
      setMsg(res);
      if (res.ok) { setFile(null); setTitle(""); }
    } catch (e) {
      setMsg({ error: e instanceof Error ? e.message : "Upload failed." });
    } finally { setPct(null); }
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <input type="file" accept="video/mp4,video/quicktime,video/webm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className={`${inputClass} sm:col-span-2`} />
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (shows above the video)" className={`${inputClass} sm:col-span-2`} />
      <label className="text-sm font-bold text-navy">Show from<input type="date" value={starts} onChange={(e) => setStarts(e.target.value)} className={inputClass} /></label>
      <label className="text-sm font-bold text-navy">Through<input type="date" value={ends} onChange={(e) => setEnds(e.target.value)} className={inputClass} /></label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="button" onClick={go} disabled={pct !== null} className="rounded-full bg-navy px-6 py-2.5 text-sm font-bold text-white hover:bg-blue disabled:opacity-50">
          {pct !== null ? `Uploading… ${pct}%` : "Post video"}
        </button>
        {msg && <p className={`text-sm font-bold ${msg.ok ? "text-tealink" : "text-redink"}`}>{msg.ok ?? msg.error}</p>}
      </div>
    </div>
  );
}

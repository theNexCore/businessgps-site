"use client";

import { useRef, useState } from "react";
import { uploadMemberDoc } from "@/lib/members/leader-actions";

/** Shrinks a phone photo so it fits under the upload limit and stays readable. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 2200 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.85));
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}

export function SignedDocUpload({ memberId, kind, label, onFile }: { memberId: number; kind: string; label: string; onFile: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function pick(f: File | undefined) {
    if (!f) return;
    setBusy(true); setMsg(null);
    try {
      const fd = new FormData();
      fd.set("id", String(memberId));
      fd.set("kind", kind);
      fd.set("file", await shrink(f));
      const res = await uploadMemberDoc(fd);
      setMsg(res.error ?? "Saved.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="font-bold text-navy">{label}</p>
        <p className={`text-sm ${onFile ? "text-tealink" : "font-bold text-redink"}`}>
          {onFile ? <a href={`/members/docs/${memberId}/${kind}`} target="_blank" rel="noopener noreferrer" className="hover:underline">Signed · on file {onFile} · view</a> : "Not on file"}
        </p>
        {msg && <p className="text-sm text-navy/70">{msg}</p>}
      </div>
      <label className={`cursor-pointer rounded-full px-5 py-2.5 text-sm font-bold text-white ${busy ? "bg-navy/50" : "bg-navy hover:bg-blue"}`}>
        {busy ? "Uploading…" : onFile ? "Replace" : "Take photo or upload"}
        <input ref={input} type="file" accept="image/*,application/pdf" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
      </label>
    </li>
  );
}

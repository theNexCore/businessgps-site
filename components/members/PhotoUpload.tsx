"use client";

import { useState, useRef, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import { savePhotoUrl } from "@/lib/members/actions";

export function PhotoUpload({ currentUrl }: { currentUrl: string | null }) {
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setStatus("Uploading…");
    try {
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/members/upload-photo",
      });
      setPreview(blob.url);
      const form = new FormData();
      form.append("photo_url", blob.url);
      startTransition(async () => {
        const result = await savePhotoUrl(undefined, form);
        setStatus(result?.ok ?? result?.error ?? null);
      });
    } catch {
      setStatus("Upload failed — try again.");
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="group relative h-24 w-24 overflow-hidden rounded-full border-2 border-faint bg-wash focus:outline-none focus:ring-2 focus:ring-blue/40"
        aria-label="Upload profile photo"
      >
        {preview ? (
          <img src={preview} alt="Profile photo" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-3xl text-navy/30">👤</span>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-navy/60 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="text-xs font-bold text-white">Change</span>
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />
      {status && (
        <p className={`text-xs font-semibold ${status.includes("fail") || status.includes("error") ? "text-redink" : "text-tealink"}`}>
          {status}
        </p>
      )}
      {busy && <p className="text-xs text-navy/50">Saving…</p>}
    </div>
  );
}

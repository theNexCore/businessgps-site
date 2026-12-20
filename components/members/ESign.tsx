"use client";

import { useState } from "react";
import { eSign } from "@/lib/members/leader-actions";

export function ESign({ kind, label, docId, docNote, signed }: {
  kind: string; label: string; docId: number | null; docNote: string | null;
  signed: { typed_name: string; signed_at: string; doc_version: string | null } | null;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [name, setName] = useState("");
  return (
    <div className="py-4">
      <p className="font-bold text-navy">{label}</p>
      {docId ? (
        <p className="text-sm"><a href={`/members/files/${docId}`} target="_blank" rel="noopener noreferrer" className="font-bold text-blue hover:underline">Read it</a>{docNote ? <span className="text-navy/55"> · {docNote}</span> : null}</p>
      ) : <p className="text-sm text-navy/55">The sheet is coming soon.</p>}
      {signed ? (
        <div className="mt-3 rounded-2xl bg-wash p-4">
          <p className="text-3xl text-navy" style={{ fontFamily: "'Brush Script MT', 'Segoe Script', cursive" }}>{signed.typed_name}</p>
          <p className="mt-1 text-xs text-navy/60">E-signed {new Date(signed.signed_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}{signed.doc_version ? ` · ${signed.doc_version}` : ""}</p>
        </div>
      ) : docId ? (
        <form action={async (f) => { const r = await eSign(f); setMsg(r.error ?? r.ok ?? null); }} className="mt-3 space-y-3">
          <input type="hidden" name="kind" value={kind} />
          <label className="flex items-start gap-2 text-sm text-navy"><input type="checkbox" name="agree" required className="mt-1" /> I’ve read it and I agree.</label>
          <input name="typed_name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Type your full name" required
            className="w-full rounded-xl border-2 border-faint px-4 py-2.5 text-navy" />
          {name && <p className="text-3xl text-navy" style={{ fontFamily: "'Brush Script MT', 'Segoe Script', cursive" }}>{name}</p>}
          <button className="rounded-full bg-redink px-6 py-2.5 text-sm font-bold text-white hover:bg-[#b30000]">Sign</button>
          {msg && <p className="text-sm font-bold text-navy">{msg}</p>}
        </form>
      ) : null}
    </div>
  );
}

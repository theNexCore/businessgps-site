import "server-only";
import { createDecipheriv } from "node:crypto";
import { sql } from "./db";
import { seatNames } from "./seats";

/** Which Materials slot/title a reference file belongs to, from its name. */
export function refDocKind(filename: string): { slot: string; title: string } | null {
  const lower = filename.toLowerCase();
  if (lower.includes("member expectations")) return { slot: "ref-member", title: "Member Expectations" };
  if (lower.includes("leadership expectations")) return { slot: "ref-leadership", title: "General Leadership Expectations" };
  const seat = seatNames.find((s) => lower.includes(s.toLowerCase()));
  return seat && /role\s*\d/.test(lower) ? { slot: "ref-role", title: seat } : null;
}

/**
 * One-time import of the December 2026 reference docs, shipped encrypted with the key in the database.
 * Runs once; afterwards the key is deleted and this does nothing.
 */
let done = false;
export async function importPendingDocs(): Promise<void> {
  if (done) return;
  const key = (await sql<{ value: string }>`SELECT value FROM app_secrets WHERE name = 'import_ref_docs_2026_12'`)[0]?.value;
  if (!key) { done = true; return; }
  const { REF_DOCS_2026_12 } = await import("./imports/ref-docs-2026-12");
  for (const f of REF_DOCS_2026_12) {
    const kind = refDocKind(f.filename);
    if (!kind) continue;
    const d = createDecipheriv("aes-256-gcm", Buffer.from(key, "hex"), Buffer.from(f.iv, "base64"));
    d.setAuthTag(Buffer.from(f.tag, "base64"));
    const buf = Buffer.concat([d.update(Buffer.from(f.data, "base64")), d.final()]);
    await sql`DELETE FROM materials WHERE slot = ${kind.slot} AND title = ${kind.title} AND chapter_id IS NULL`;
    await sql`
      INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, week, size_bytes, content, slot, note)
      VALUES (${kind.title}, ${f.filename}, ${"application/pdf"}, ${["all"]}, NULL, NULL, NULL, ${buf.length}, ${buf}, ${kind.slot},
              ${"Version 1 · Effective December 19, 2026"})`;
  }
  await sql`DELETE FROM app_secrets WHERE name = 'import_ref_docs_2026_12'`;
  done = true;
}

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
 * One-time import of docs shipped encrypted in lib/members/imports/pending.ts, with the key in the database.
 * Runs once per key; afterwards the key is deleted and this does nothing.
 */
let finished = false;
export async function importPendingDocs(): Promise<void> {
  if (finished) return;
  const claimed = await sql<{ value: string }>`DELETE FROM app_secrets WHERE name = 'import_pending' RETURNING value`;
  const key = claimed[0]?.value;
  if (!key) { finished = true; return; }
  const { PENDING_DOCS } = await import("./imports/pending");
  const effective = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "long", day: "numeric", year: "numeric" }).format(new Date());
  for (const f of PENDING_DOCS) {
    const d = createDecipheriv("aes-256-gcm", Buffer.from(key, "hex"), Buffer.from(f.iv, "base64"));
    d.setAuthTag(Buffer.from(f.tag, "base64"));
    const buf = Buffer.concat([d.update(Buffer.from(f.data, "base64")), d.final()]);
    const prev = (await sql<{ note: string | null }>`SELECT note FROM materials WHERE slot = ${f.slot} AND chapter_id IS NULL ORDER BY uploaded_at DESC LIMIT 1`)[0]?.note;
    const version = (Number(prev?.match(/Version (\d+)/)?.[1]) || 0) + 1;
    await sql`DELETE FROM materials WHERE slot = ${f.slot} AND chapter_id IS NULL`;
    await sql`
      INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, week, size_bytes, content, slot, note)
      VALUES (${f.title}, ${f.filename}, ${"application/pdf"}, ${["all"]}, NULL, NULL, NULL, ${buf.length}, ${buf}, ${f.slot},
              ${`Version ${version} · Effective ${effective}`})`;
  }
  finished = true;
}

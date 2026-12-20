import "server-only";
import { put } from "@vercel/blob";
import { sql } from "./db";

/**
 * Book summary audio, made with ElevenLabs (ELEVENLABS_API_KEY in Vercel).
 * Two versions each month: a man's voice and a woman's voice, members pick one.
 */
export const VOICES = {
  male: { id: process.env.ELEVENLABS_VOICE_MALE ?? "zD5RRa1ndly0YgnhdKgR", name: "Jesse" }, // Jesse – Natural Audiobook American Male
  female: { id: "gJx1vCzNCD1EQHT212Ls", name: "Ava" }, // Ava – Eager, Helpful and Understanding (replaced Laura, Jan 2027)
};
const MODEL = "eleven_multilingual_v2";
const CHUNK = 4000; // characters per request; stitched back together as one MP3

function chunks(text: string): string[] {
  const paras = text.replace(/\r/g, "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const p of paras) {
    if (cur && cur.length + p.length + 2 > CHUNK) { out.push(cur); cur = ""; }
    if (p.length > CHUNK) {
      for (const s of p.match(/[^.!?]+[.!?]+["”’)]*\s*|.+$/g) ?? [p]) {
        if (cur.length + s.length > CHUNK) { out.push(cur); cur = ""; }
        cur += s;
      }
    } else cur = cur ? `${cur}\n\n${p}` : p;
  }
  if (cur) out.push(cur);
  return out;
}

async function speak(text: string, voiceId: string): Promise<Buffer> {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set in Vercel.");
  if (!voiceId) throw new Error("No voice chosen yet.");
  const parts = chunks(text);
  const bufs: Buffer[] = new Array(parts.length);
  // Several pieces at once (the plan allows 5 at a time) so a long summary finishes well inside the time limit.
  let next = 0;
  async function worker() {
    while (next < parts.length) {
      const i = next++;
      for (let attempt = 0; ; attempt++) {
        const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
          method: "POST",
          headers: { "xi-api-key": key!, "Content-Type": "application/json", Accept: "audio/mpeg" },
          body: JSON.stringify({
            text: parts[i],
            model_id: MODEL,
            previous_text: parts[i - 1]?.slice(-500),
            next_text: parts[i + 1]?.slice(0, 500),
          }),
        });
        if (res.status === 429 && attempt < 4) { await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); continue; }
        if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 200)}`);
        bufs[i] = Buffer.from(await res.arrayBuffer());
        break;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, parts.length) }, worker));
  return Buffer.concat(bufs);
}

/** Make both versions for one book and attach them. Safe to call twice: it claims the job first. */
export async function generateBookAudio(bookId: number): Promise<void> {
  // A run cut off by the time limit leaves 'making' behind; after 20 minutes it can be claimed again.
  const claimed = await sql<{ id: number; title: string; month: string; chapter_id: string | null; summary_text: string; audio_material_id: number | null; audio_alt_material_id: number | null }>`
    UPDATE books SET audio_status = 'making', audio_error = NULL, audio_started_at = now()
    WHERE id = ${bookId} AND summary_text IS NOT NULL
      AND (coalesce(audio_status, '') <> 'making' OR audio_started_at IS NULL OR audio_started_at < now() - interval '20 minutes')
    RETURNING id, title, month, chapter_id, summary_text, audio_material_id, audio_alt_material_id`;
  const book = claimed[0];
  if (!book) return;
  try {
    // Check credits first: a run that runs out partway wastes everything it already used.
    const key = process.env.ELEVENLABS_API_KEY;
    const done = { male: book.audio_material_id, female: book.audio_alt_material_id };
    const needed = (2 - (done.male ? 1 : 0) - (done.female ? 1 : 0)) * (`${book.title}. Our summary.\n\n${book.summary_text}`).length;
    const sub = key ? await fetch("https://api.elevenlabs.io/v1/user/subscription", { headers: { "xi-api-key": key } }).then((r) => r.ok ? r.json() : null).catch(() => null) : null;
    if (sub && typeof sub.character_limit === "number" && typeof sub.character_count === "number") {
      const left = sub.character_limit - sub.character_count;
      if (left < needed) throw new Error(`Not enough ElevenLabs credits: both voices need about ${needed.toLocaleString()}, and ${left.toLocaleString()} are left. Nothing was spent. Add credits or shorten the script, then save again.`);
    }
    const ids: Record<"male" | "female", number> = { male: done.male ?? 0, female: done.female ?? 0 };
    for (const kind of ["male", "female"] as const) {
      if (ids[kind]) continue; // already recorded on an earlier run
      const v = VOICES[kind];
      const audio = await speak(`${book.title}. Our summary.\n\n${book.summary_text}`, v.id);
      const slug = book.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const blob = await put(`book-audio/${slug}-${kind}.mp3`, audio, { access: "private", contentType: "audio/mpeg", addRandomSuffix: true });
      const [row] = await sql<{ id: number }>`
        INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, size_bytes, content, blob_url, duration_seconds)
        VALUES (${`${book.title}: our summary (${v.name})`}, ${`${slug}-${kind}.mp3`}, 'audio/mpeg', ${["all"]}, ${book.chapter_id}, ${book.month}, ${audio.length}, NULL, ${blob.url}, ${Math.round(audio.length / 16000)})
        RETURNING id`;
      ids[kind] = row.id;
      // Save each voice as soon as it's done, so a cut-off run never records it twice.
      if (kind === "male") await sql`UPDATE books SET audio_material_id = ${row.id} WHERE id = ${book.id}`;
      else await sql`UPDATE books SET audio_alt_material_id = ${row.id} WHERE id = ${book.id}`;
    }
    await sql`UPDATE books SET audio_material_id = ${ids.male}, audio_alt_material_id = ${ids.female}, audio_status = 'ready' WHERE id = ${book.id}`;
  } catch (e) {
    await sql`UPDATE books SET audio_status = 'failed', audio_error = ${e instanceof Error ? e.message : "Audio failed."} WHERE id = ${book.id}`;
  }
}

/** Every book with summary text saved but no audio yet. */
export async function pendingBookAudio() {
  const rows = await sql<{ id: number }>`
    SELECT id FROM books WHERE summary_text IS NOT NULL AND (audio_material_id IS NULL OR audio_alt_material_id IS NULL)
      AND coalesce(audio_status, '') <> 'failed'
      AND (audio_status IS NULL OR audio_status = 'queued'
           OR (audio_status = 'making' AND (audio_started_at IS NULL OR audio_started_at < now() - interval '20 minutes')))`;
  return rows.map((r) => r.id);
}

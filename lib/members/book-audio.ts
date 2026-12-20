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
  const bufs: Buffer[] = [];
  for (let i = 0; i < parts.length; i++) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text: parts[i],
        model_id: MODEL,
        previous_text: parts[i - 1]?.slice(-500),
        next_text: parts[i + 1]?.slice(0, 500),
      }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 200)}`);
    bufs.push(Buffer.from(await res.arrayBuffer()));
  }
  return Buffer.concat(bufs);
}

/** Make both versions for one book and attach them. Safe to call twice: it claims the job first. */
export async function generateBookAudio(bookId: number): Promise<void> {
  const claimed = await sql<{ id: number; title: string; month: string; chapter_id: string | null; summary_text: string }>`
    UPDATE books SET audio_status = 'making', audio_error = NULL
    WHERE id = ${bookId} AND summary_text IS NOT NULL AND coalesce(audio_status, '') <> 'making'
    RETURNING id, title, month, chapter_id, summary_text`;
  const book = claimed[0];
  if (!book) return;
  try {
    // Check credits first: a run that runs out partway wastes everything it already used.
    const key = process.env.ELEVENLABS_API_KEY;
    const needed = 2 * (`${book.title}. Our summary.\n\n${book.summary_text}`).length;
    const sub = key ? await fetch("https://api.elevenlabs.io/v1/user/subscription", { headers: { "xi-api-key": key } }).then((r) => r.ok ? r.json() : null).catch(() => null) : null;
    if (sub && typeof sub.character_limit === "number" && typeof sub.character_count === "number") {
      const left = sub.character_limit - sub.character_count;
      if (left < needed) throw new Error(`Not enough ElevenLabs credits: both voices need about ${needed.toLocaleString()}, and ${left.toLocaleString()} are left. Nothing was spent. Add credits or shorten the script, then save again.`);
    }
    const ids: Record<"male" | "female", number> = { male: 0, female: 0 };
    for (const kind of ["male", "female"] as const) {
      const v = VOICES[kind];
      const audio = await speak(`${book.title}. Our summary.\n\n${book.summary_text}`, v.id);
      const slug = book.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const blob = await put(`book-audio/${slug}-${kind}.mp3`, audio, { access: "private", contentType: "audio/mpeg", addRandomSuffix: true });
      const [row] = await sql<{ id: number }>`
        INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, size_bytes, content, blob_url, duration_seconds)
        VALUES (${`${book.title}: our summary (${v.name})`}, ${`${slug}-${kind}.mp3`}, 'audio/mpeg', ${["all"]}, ${book.chapter_id}, ${book.month}, ${audio.length}, NULL, ${blob.url}, ${Math.round(audio.length / 16000)})
        RETURNING id`;
      ids[kind] = row.id;
    }
    await sql`UPDATE books SET audio_material_id = ${ids.male}, audio_alt_material_id = ${ids.female}, audio_status = 'ready' WHERE id = ${book.id}`;
  } catch (e) {
    await sql`UPDATE books SET audio_status = 'failed', audio_error = ${e instanceof Error ? e.message : "Audio failed."} WHERE id = ${book.id}`;
  }
}

/** Every book with summary text saved but no audio yet. */
export async function pendingBookAudio() {
  const rows = await sql<{ id: number }>`
    SELECT id FROM books WHERE summary_text IS NOT NULL AND audio_material_id IS NULL
      AND (audio_status IS NULL OR audio_status = 'queued'
           OR (audio_status = 'making' AND created_at < now() - interval '1 hour'))`;
  return rows.map((r) => r.id);
}

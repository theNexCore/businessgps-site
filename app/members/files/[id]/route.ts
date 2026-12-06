import { currentMember } from "@/lib/members/dal";
import { get } from "@vercel/blob";
import { canSeeMaterial, sql } from "@/lib/members/db";
import { sendEmail } from "@/lib/members/notify";

const ALERT_THRESHOLD = 25; // downloads in one 24-hour window triggers first alert
const ALERT_EMAIL = process.env.ADMIN_ALERT_EMAIL ?? "jim@ourbizgps.com";

/** Streams one material to a signed-in member it is meant for. Supports Range for audio. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const me = await currentMember();
  if (!me) return new Response("Sign in first.", { status: 401 });
  const id = Number((await ctx.params).id);
  const rows = await sql<{ filename: string; content_type: string; audience: string[]; chapter_id: string | null; content: Buffer | null; blob_url: string | null }>`
    SELECT filename, content_type, audience, chapter_id, content, blob_url FROM materials WHERE id = ${id}`;
  const f = rows[0];
  if (!f || (f.chapter_id && f.chapter_id !== me.chapter_id && me.role !== "admin") || !(me.role === "admin" || canSeeMaterial(f.audience, me))) {
    return new Response("Not found.", { status: 404 });
  }

  // Log this download and check for excessive activity (fire-and-forget, never blocks the response)
  void logAndCheck(me.id, id, me.chapter_id, me.name ?? me.email ?? String(me.id));

  const headers: Record<string, string> = {
    "Content-Type": f.content_type,
    "Content-Disposition": `${f.content_type.startsWith("audio/") && !new URL(req.url).searchParams.has("download") ? "inline" : "attachment"}; filename="${f.filename.replace(/"/g, "")}"`,
    "Cache-Control": "private, no-store",
    "Accept-Ranges": "bytes",
  };
  if (f.blob_url) {
    // Private Blob: stream it through, passing Range along so audio can seek.
    const rangeHeader = req.headers.get("range");
    const res = await get(f.blob_url, { access: "private", headers: rangeHeader ? { range: rangeHeader } : undefined });
    if (!res || !res.stream) return new Response("Not found.", { status: 404 });
    const out = new Headers(headers);
    for (const h of ["content-length", "content-range"]) { const v = res.headers.get(h); if (v) out.set(h, v); }
    return new Response(res.stream, { status: res.headers.get("content-range") ? 206 : 200, headers: out });
  }
  const body = f.content;
  if (!body) return new Response("Not found.", { status: 404 });
  const range = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
    return new Response(new Uint8Array(body.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${body.length}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(new Uint8Array(body), { headers: { ...headers, "Content-Length": String(body.length) } });
}

async function logAndCheck(memberId: number, materialId: number, chapterId: string, memberName: string) {
  try {
    // Insert log row
    await sql`
      INSERT INTO download_log (member_id, material_id, chapter_id)
      VALUES (${memberId}, ${materialId}, ${chapterId})`;

    // Count downloads in the last 24 hours for this member
    const [{ count }] = await sql<{ count: string }>`
      SELECT COUNT(*)::text AS count FROM download_log
      WHERE member_id = ${memberId} AND downloaded_at > now() - interval '24 hours'`;

    const n = Number(count);

    // Alert exactly at threshold, then again at every 10 above it, to avoid spam
    if (n === ALERT_THRESHOLD || (n > ALERT_THRESHOLD && (n - ALERT_THRESHOLD) % 10 === 0)) {
      await sendAlert(memberId, memberName, chapterId, n);
    }
  } catch (err) {
    console.error("[download-log] error:", err);
  }
}

async function sendAlert(memberId: number, memberName: string, chapterId: string, count: number) {
  const subject = `⚠️ High download activity — ${memberName} (${count} files in 24 h)`;
  const text = [
    `A member has downloaded ${count} files in the past 24 hours.`,
    ``,
    `Member: ${memberName} (ID ${memberId})`,
    `Chapter: ${chapterId}`,
    `Downloads in last 24 hours: ${count}`,
    ``,
    `Log in to review: https://ourbizgps.com/members/lead`,
  ].join("\n");
  await sendEmail({ to: ALERT_EMAIL, subject, text });
}

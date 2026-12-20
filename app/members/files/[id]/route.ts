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
  const rows = await sql<{ filename: string; content_type: string; audience: string[]; chapter_id: string | null; content: Buffer | null; blob_url: string | null; size_bytes: number | null; month: string | null }>`
    SELECT filename, content_type, audience, chapter_id, content, blob_url, size_bytes, month FROM materials WHERE id = ${id}`;
  const f = rows[0];
  if (!f || (f.chapter_id && f.chapter_id !== me.chapter_id && me.role !== "admin") || !(me.role === "admin" || canSeeMaterial(f.audience, me))) {
    return new Response("Not found.", { status: 404 });
  }

  // Only archive materials (month < current month) are subject to the download limit.
  // Current-month and undated materials (audio, meeting docs, etc.) always download freely.
  const currentMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"
  const isArchive = f.month !== null && f.month < currentMonth;

  if (isArchive) {
    const blocked = await checkAndLog(me.id, id, me.chapter_id, me.name ?? me.email ?? String(me.id));
    if (blocked) return new Response("Download limit reached. Contact your chapter leader.", { status: 429 });
  }

  const headers: Record<string, string> = {
    "Content-Type": f.content_type,
    "Content-Disposition": `${(f.content_type.startsWith("audio/") || f.content_type.startsWith("video/")) && !new URL(req.url).searchParams.has("download") ? "inline" : "attachment"}; filename="${f.filename.replace(/"/g, "")}"`,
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
    // If the blob stream omits Content-Length (private blobs), use stored size so audio player shows duration
    if (!out.has("content-length") && f.size_bytes) out.set("content-length", String(f.size_bytes));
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

/** Returns true if the member is over the limit (do not serve the file). */
async function checkAndLog(memberId: number, materialId: number, chapterId: string, memberName: string): Promise<boolean> {
  try {
    // Count BEFORE logging this attempt
    const [{ count: before }] = await sql<{ count: string }>`
      SELECT COUNT(*)::text AS count FROM download_log
      WHERE member_id = ${memberId} AND downloaded_at > now() - interval '24 hours'`;

    const n = Number(before);

    if (n >= ALERT_THRESHOLD) {
      // Already at or over limit — alert on the first blocked attempt, then every 10
      if (n === ALERT_THRESHOLD || (n - ALERT_THRESHOLD) % 10 === 0) {
        void sendAlert(memberId, memberName, chapterId, n);
      }
      return true; // blocked
    }

    // Under limit — log and serve
    await sql`
      INSERT INTO download_log (member_id, material_id, chapter_id)
      VALUES (${memberId}, ${materialId}, ${chapterId})`;

    // Send alert exactly when they hit the threshold
    if (n + 1 === ALERT_THRESHOLD) {
      void sendAlert(memberId, memberName, chapterId, n + 1);
    }

    return false;
  } catch (err) {
    console.error("[download-log] error:", err);
    return false; // on DB error, don't block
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

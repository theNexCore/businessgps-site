import { currentMember } from "@/lib/members/dal";
import { canSeeMaterial, sql } from "@/lib/members/db";

/** Streams one material to a signed-in member it is meant for. Supports Range for audio. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const me = await currentMember();
  if (!me) return new Response("Sign in first.", { status: 401 });
  const id = Number((await ctx.params).id);
  const rows = await sql<{ filename: string; content_type: string; audience: string[]; chapter_id: string | null; content: Buffer }>`
    SELECT filename, content_type, audience, chapter_id, content FROM materials WHERE id = ${id}`;
  const f = rows[0];
  if (!f || (f.chapter_id && f.chapter_id !== me.chapter_id && me.role !== "admin") || !(me.role === "admin" || canSeeMaterial(f.audience, me))) {
    return new Response("Not found.", { status: 404 });
  }
  const body = f.content;
  const headers: Record<string, string> = {
    "Content-Type": f.content_type,
    "Content-Disposition": `${f.content_type.startsWith("audio/") ? "inline" : "attachment"}; filename="${f.filename.replace(/"/g, "")}"`,
    "Cache-Control": "private, no-store",
    "Accept-Ranges": "bytes",
  };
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

import { currentMember } from "@/lib/members/dal";
import { get } from "@vercel/blob";
import { canSeeMaterial, sql } from "@/lib/members/db";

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

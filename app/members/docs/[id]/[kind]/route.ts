import { currentMember } from "@/lib/members/dal";
import { sql } from "@/lib/members/db";

/** A member's signed expectations sheet: admins, or the member themselves. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const me = await currentMember();
  const { id, kind } = await params;
  const memberId = Number(id);
  if (!me || me.status !== "active" || (me.role !== "admin" && me.id !== memberId)) return new Response("Not found", { status: 404 });
  const [f] = await sql<{ filename: string; content_type: string; content: Buffer }>`
    SELECT filename, content_type, content FROM member_docs WHERE member_id = ${memberId} AND kind = ${kind}`;
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.content), {
    headers: { "Content-Type": f.content_type, "Content-Disposition": `inline; filename="${f.filename.replace(/"/g, "")}"`, "Cache-Control": "private, no-store" },
  });
}

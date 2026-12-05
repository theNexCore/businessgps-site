import { currentMember } from "@/lib/members/dal";
import { sql } from "@/lib/members/db";

/** New referrals sent to the signed-in member, for the pop-up. */
export async function GET() {
  const me = await currentMember();
  if (!me || me.status !== "active") return Response.json({ referrals: [] }, { status: 401 });
  const referrals = await sql<{ id: number; from_name: string; contact_name: string; notes: string | null }>`
    SELECT r.id, f.name AS from_name, r.contact_name, r.notes
    FROM referrals r JOIN members f ON f.id = r.from_member
    WHERE r.to_member = ${me.id} AND r.status = 'new' ORDER BY r.created_at DESC LIMIT 10`;
  return Response.json({ referrals }, { headers: { "Cache-Control": "no-store" } });
}

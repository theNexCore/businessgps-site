import { generateBookAudio, pendingBookAudio } from "@/lib/members/book-audio";
import { purgeOldWeeklyDocs } from "@/lib/members/queries";

export const maxDuration = 300;

/** Daily backup: makes audio for any book whose summary text is saved but not voiced yet. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("No.", { status: 401 });
  const purged = await purgeOldWeeklyDocs().catch(() => 0); // weekly docs 120 days past their month
  const ids = await pendingBookAudio();
  for (const id of ids.slice(0, 1)) await generateBookAudio(id);
  return Response.json({ pending: ids.length, made: Math.min(ids.length, 1), purged });
}

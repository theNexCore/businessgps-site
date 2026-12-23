import { requireMember, isLeader } from "@/lib/members/dal";
import { chapterFeed } from "@/lib/members/queries";
import { deleteFeedPost, markFeedSeen, postToFeed } from "@/lib/members/member-actions";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { Card, TextArea } from "@/components/members/fields";
import { chapters } from "@/data/chapters";

export const metadata = { title: "Chapter Feed" };

const KIND = {
  win: { label: "Win", cls: "bg-tealink/10 text-tealink" },
  question: { label: "Question for the group", cls: "bg-blue/10 text-blue" },
  announcement: { label: "Announcement", cls: "bg-red/10 text-redink" },
} as const;

function when(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export default async function FeedPage() {
  const me = await requireMember();
  const leader = isLeader(me);
  const posts = await chapterFeed(me.chapter_id);
  await markFeedSeen().catch(() => {});
  const chapterName = chapters.find((c) => c.id === me.chapter_id)?.name ?? "your chapter";
  const canDelete = (memberId: number) => memberId === me.id || me.role !== "member";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-navy/50">{chapterName}</p>
        <h1 className="text-2xl font-extrabold text-navy">Chapter Feed</h1>
        <p className="mt-1 text-navy/65">Wins, questions for the group, and announcements from leadership. Everyone in the chapter sees new posts the next time they sign in.</p>
      </div>

      <Card eyebrow="Post to the chapter" title="What's happening?">
        <ActionForm action={postToFeed} className="space-y-4" resetOnSuccess>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-navy">
            <label className="flex items-center gap-2"><input type="radio" name="kind" value="win" defaultChecked /> A win</label>
            <label className="flex items-center gap-2"><input type="radio" name="kind" value="question" /> A question for the group</label>
            {leader && <label className="flex items-center gap-2"><input type="radio" name="kind" value="announcement" /> An announcement (leadership)</label>}
          </div>
          <TextArea label="Your post" name="body" rows={3} required maxLength={2000} />
          <Submit variant="navy">Post</Submit>
        </ActionForm>
      </Card>

      {posts.length === 0 && <p className="rounded-[var(--radius-panel)] bg-wash px-6 py-10 text-center text-navy/60">Nothing posted yet. Be the first: share a win or ask the group a question.</p>}

      {posts.map((p) => (
        <article key={p.id} className={`rounded-[var(--radius-panel)] border bg-white p-6 ${p.kind === "announcement" ? "border-red/40" : "border-faint"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-navy">{p.name}{p.business ? <span className="font-normal text-navy/55"> · {p.business}</span> : null}</p>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${KIND[p.kind].cls}`}>{KIND[p.kind].label}</span>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-navy/90">{p.body}</p>
          <div className="mt-2 flex items-center gap-4 text-xs text-navy/50">
            <span>{when(p.created_at)}</span>
            {canDelete(p.member_id) && <form action={deleteFeedPost}><input type="hidden" name="id" value={p.id} /><button className="font-bold text-redink hover:underline">Delete</button></form>}
          </div>

          {p.replies.length > 0 && (
            <ul className="mt-4 space-y-3 border-l-2 border-faint pl-4">
              {p.replies.map((r) => (
                <li key={r.id} className="text-sm">
                  <p><span className="font-bold text-navy">{r.name}</span> <span className="text-navy/50">· {when(r.created_at)}</span></p>
                  <p className="whitespace-pre-wrap text-navy/85">{r.body}</p>
                  {canDelete(r.member_id) && <form action={deleteFeedPost}><input type="hidden" name="id" value={r.id} /><button className="text-xs font-bold text-redink hover:underline">Delete</button></form>}
                </li>
              ))}
            </ul>
          )}

          <ActionForm action={postToFeed} className="mt-4 flex gap-2" resetOnSuccess>
            <input type="hidden" name="parent" value={p.id} />
            <input name="body" required maxLength={2000} placeholder={p.kind === "question" ? "Answer or help out…" : "Reply…"}
              className="min-w-0 flex-1 rounded-full border-2 border-faint px-4 py-2 text-sm focus:border-blue focus:outline-none" />
            <Submit variant="navy">Reply</Submit>
          </ActionForm>
        </article>
      ))}
    </div>
  );
}

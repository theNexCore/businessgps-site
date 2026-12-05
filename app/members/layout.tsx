import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { MemberNav } from "@/components/members/MemberNav";
import { requireMember, isLeader } from "@/lib/members/dal";
import { logout, switchChapter } from "@/lib/members/auth-actions";
import { chapters } from "@/data/chapters";

export const metadata: Metadata = { title: { default: "Back Office", template: "%s · Back Office — BusinessGPS" }, robots: { index: false } };

export default async function MembersLayout({ children }: { children: React.ReactNode }) {
  const me = await requireMember();
  const chapter = chapters.find((c) => c.id === me.chapter_id);
  return (
    <div className="bg-wash pb-20">
      <div className="on-navy bg-navy text-white">
        <Container className="pt-8 pb-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal">{chapter?.name ?? "BusinessGPS"}</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight">{me.name}{me.seat ? <span className="ml-2 text-base font-semibold text-white/70">· {me.seat}</span> : null}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {me.chapters.length > 1 && (
                <form action={switchChapter} className="flex items-center gap-2">
                  <label htmlFor="chapter-switch" className="text-sm font-semibold text-white/75">Chapter</label>
                  <select id="chapter-switch" name="chapter" defaultValue={me.chapter_id} className="rounded-full border-2 border-white/30 bg-navy px-3 py-1.5 text-sm font-bold text-white">
                    {me.chapters.map((c) => (
                      <option key={c.chapter_id} value={c.chapter_id}>
                        {chapters.find((x) => x.id === c.chapter_id)?.name ?? c.chapter_id}{c.seat ? ` · ${c.seat}` : ""}
                      </option>
                    ))}
                  </select>
                  <button className="rounded-full bg-white px-3 py-1.5 text-sm font-bold text-navy hover:bg-faint">Go</button>
                </form>
              )}
              <form action={logout}>
                <button className="rounded-full border-2 border-white/30 px-4 py-1.5 text-sm font-bold text-white/85 hover:border-white hover:text-white">Sign out</button>
              </form>
            </div>
          </div>
          <div className="mt-6">
            <MemberNav leader={isLeader(me)} />
          </div>
        </Container>
      </div>
      <Container className="pt-8">{children}</Container>
    </div>
  );
}

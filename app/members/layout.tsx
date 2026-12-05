import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { MemberNav } from "@/components/members/MemberNav";
import { requireMember, isLeader } from "@/lib/members/dal";
import { logout } from "@/lib/members/auth-actions";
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
            <form action={logout}>
              <button className="rounded-full border-2 border-white/30 px-4 py-1.5 text-sm font-bold text-white/85 hover:border-white hover:text-white">Sign out</button>
            </form>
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

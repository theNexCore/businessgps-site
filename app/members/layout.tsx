import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { MemberNav } from "@/components/members/MemberNav";
import { requireMember, isLeader } from "@/lib/members/dal";
import { activePopupVideo, adminApprovalsWaiting, roleDocId, spotlightDocId, ensureAllChapterMeetings, markLapsedMembers, unseenFeed, mySpotlight, retireLaunchCoaches, todaysMeeting } from "@/lib/members/queries";
import { sql } from "@/lib/members/db";
import Link from "next/link";
import { ReferralAlert } from "@/components/members/ReferralAlert";
import { logout, switchChapter } from "@/lib/members/auth-actions";
import { chapters } from "@/data/chapters";
import { PayPopup } from "@/components/members/PayPopup";
import { importPendingDocs } from "@/lib/members/import-docs";
import { after } from "next/server";
import { generateBookAudio, pendingBookAudio } from "@/lib/members/book-audio";
import { SpotlightPopup } from "@/components/members/SpotlightPopup";
import { VideoPopup } from "@/components/members/VideoPopup";
import { ApprovalsPopup } from "@/components/members/ApprovalsPopup";
import { SeatPopup } from "@/components/members/SeatPopup";
import { FeedPopup } from "@/components/members/FeedPopup";
import { RoleDuties } from "@/components/members/RoleDuties";
import { SPOTLIGHT_FORMATS } from "@/lib/members/seats";
import { fmtDate } from "@/components/members/fields";

// Book audio is recorded in the background after a page load; give it room.
export const maxDuration = 800;

export const metadata: Metadata = { title: { default: "Back Office", template: "%s · Back Office — BusinessGPS" }, robots: { index: false } };

export default async function MembersLayout({ children }: { children: React.ReactNode }) {
  await retireLaunchCoaches();
  await ensureAllChapterMeetings();
  await markLapsedMembers();
  await importPendingDocs().catch(() => {});
  // Any book with a saved script but no audio starts recording on the next page load.
  const waitingAudio = await pendingBookAudio().catch(() => [] as number[]);
  if (waitingAudio.length) after(() => generateBookAudio(waitingAudio[0]));
  const me = await requireMember();
  const chapter = chapters.find((c) => c.id === me.chapter_id);
  const spotlight = await mySpotlight(me.id);
  const approvals = me.role === "admin" ? await adminApprovalsWaiting() : 0;
  const video = await activePopupVideo();
  const freshFeed = await unseenFeed(me.id, me.chapter_id).catch(() => []);
  // A new seat pops up until they acknowledge it.
  // New seats pop up until acknowledged (stored as "Seat A + Seat B").
  const mySeats = me.seats ?? (me.seat ? [me.seat] : []);
  const seatKey = mySeats.join(" + ");
  const seatToAck = seatKey
    ? ((await sql<{ ack: string | null }>`SELECT seat_acknowledged AS ack FROM member_chapters WHERE member_id = ${me.id} AND chapter_id = ${me.chapter_id}`)[0]?.ack === seatKey ? null : seatKey)
    : null;
  const owes = me.payment_status === "past due" || me.payment_status === "not set up";
  // On meeting day, every leader (any seat holder) gets a check-in prompt on every page.
  const today = isLeader(me) ? await todaysMeeting(me.chapter_id) : null;
  const pending = me.role === "admin" // only admins approve new accounts
    ? (await sql<{ n: number }>`
        SELECT count(*)::int AS n FROM members m JOIN member_chapters mc ON mc.member_id = m.id
        WHERE m.status = 'pending' AND (mc.chapter_id = ${me.chapter_id} OR ${me.role === "admin"})`)[0]?.n ?? 0
    : 0;
  return (
    <div className="bg-wash pb-20">
      {owes && (me.payment_status === "past due" || me.payment_status === "not set up") && <PayPopup status={me.payment_status} />}
      {approvals > 0 && <ApprovalsPopup count={approvals} />}
      {!owes && !approvals && video && <VideoPopup title={video.title} src={`/members/files/${video.material_id}`} />}
      {!owes && !approvals && !video && seatToAck && <SeatPopup seat={seatToAck}><div className="space-y-6">{await Promise.all(mySeats.map(async (st) => <RoleDuties key={st} seat={st} docId={await roleDocId(st)} />))}</div></SeatPopup>}
      {!owes && !approvals && !video && !seatToAck && !spotlight && freshFeed.length > 0 && (
        <FeedPopup chapter={chapters.find((c) => c.id === me.chapter_id)?.name ?? "Your chapter"}
          items={freshFeed.map((f) => ({ id: f.id, kind: f.kind, name: f.name, body: f.body, reply: !!f.parent_id }))} />
      )}
      {!owes && !approvals && !video && !seatToAck && spotlight && <SpotlightPopup when={fmtDate(spotlight.meets_on, { weekday: "long", month: "long", day: "numeric" })} format={spotlight.format} formats={SPOTLIGHT_FORMATS} prepDoc={await spotlightDocId()} />}
      <div className="on-navy bg-navy text-white">
        <Container className="pt-8 pb-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal">{chapter?.name ?? "BusinessGPS"}</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight">{me.name}{mySeats.length ? <span className="ml-2 text-base font-semibold text-white/70">· {mySeats.join(" · ")}</span> : null}</p>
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
            <MemberNav leader={isLeader(me)} admin={me.role === "admin"} />
          </div>
        </Container>
      </div>
      {pending > 0 && (
        <div className="bg-blue text-white">
          <Container className="flex flex-wrap items-center justify-between gap-3 py-3">
            <p className="font-bold">{pending} new sign-up{pending === 1 ? "" : "s"} waiting for approval.</p>
            <Link href="/members/lead" className="rounded-full bg-white px-5 py-2 text-sm font-bold text-blue hover:bg-faint">Review</Link>
          </Container>
        </div>
      )}
      {today && (
        <div className="bg-redink text-white">
          <Container className="flex flex-wrap items-center justify-between gap-3 py-3">
            <p className="font-bold">Meeting day: {today.title}. Check members and guests in as they arrive.</p>
            <Link href={`/members/lead/check-in?m=${today.id}`} className="rounded-full bg-white px-5 py-2 text-sm font-bold text-redink hover:bg-faint">
              Open check-in
            </Link>
          </Container>
        </div>
      )}
      <ReferralAlert />
      <Container className="pt-8">{children}</Container>
    </div>
  );
}

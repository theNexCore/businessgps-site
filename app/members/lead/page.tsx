import Link from "next/link";
import { canSeeMaterial } from "@/lib/members/db";
import { requireLeader } from "@/lib/members/dal";
import { upcomingSpotlightMeetings, deniedMembers, chapterStates, lastSpotlights, spotlightsBetween, todayCentral, recentMeetings, chapterReferrals, paymentTotals, allMembers, chapterAttendance, chapterMembers, currentBook, materialsList, membershipsFor, membersAtAGlance, deactivationRequests, chapterAddRequests, posts, upcomingMeetings } from "@/lib/members/queries";
import { MembersGlance } from "@/components/members/MembersGlance";
import { chapters } from "@/data/chapters";
import { launchChapter, addSpotlight, removeSpotlight, setPaymentStatus, addMember, addToChapter, removeFromChapter, deleteMaterial, deletePost, saveMeeting, savePost, setMemberStatus, rejectDeactivation, decideChapterAdd, setRole, setSeat, uploadMaterial, approveEvent, rejectEvent } from "@/lib/members/leader-actions";
import { pendingEvents, LAUNCH_PHASE, addMonths, bookMonthKey } from "@/lib/members/queries";
import { SPOTLIGHT_FORMATS, seatNames as SEAT_NAMES } from "@/lib/members/seats";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { BulkUpload } from "@/components/members/BulkUpload";
import { PAYMENT_LABELS, PAYMENT_STATUSES } from "@/lib/members/db";
import { Card, Field, Select, TextArea, fmtDate, inputClass, money } from "@/components/members/fields";

export const metadata = { title: "Leadership" };

export default async function LeadPage({ searchParams }: { searchParams: Promise<{ chapter?: string; status?: string; spot?: string }> }) {
  const me = await requireLeader();
  const admin = me.role === "admin";
  // Admins can filter the member list by any chapter, or see everyone. Leaders see their chapter.
  const { chapter: requested, status: statusFilter, spot: spotRequested } = await searchParams;
  const filter = admin && (requested === "all" || chapters.some((c) => c.id === requested)) ? requested! : me.chapter_id;
  const showAll = filter === "all";
  // The chapter's meetings, posts, files and referrals follow the chapter picked at the top.
  const viewChapter = showAll ? me.chapter_id : filter;
  const [people, att, meetings, feed, files, book, refs, weekRows, pendingEvts] = await Promise.all([
    showAll ? allMembers(true) : chapterMembers(filter, true),
    showAll ? Promise.resolve([]) : chapterAttendance(filter),
    upcomingMeetings(viewChapter, 10, null),
    posts(viewChapter, 30),
    materialsList(viewChapter),
    currentBook(viewChapter),
    chapterReferrals(viewChapter),
    recentMeetings(viewChapter, 20),
    pendingEvents(viewChapter),
  ]);
  const [states, denied] = admin ? await Promise.all([chapterStates(), deniedMembers()]) : [[], []];
  // Spotlights have their own chapter picker; it starts on the chapter picked at the top.
  const spotChapter = admin && spotRequested && chapters.some((c) => c.id === spotRequested) ? spotRequested : showAll ? me.chapter_id : filter;
  const [spots, lastSpots, spotMeetings, spotPeople] = await Promise.all([
    spotlightsBetween(spotChapter, todayCentral(), "2999-12-31"),
    lastSpotlights(showAll ? me.chapter_id : filter),
    upcomingSpotlightMeetings(spotChapter),
    spotChapter !== filter ? chapterMembers(spotChapter, true) : Promise.resolve(null),
  ]);
  const spotMembers = (spotPeople ?? people).filter((p) => p.status === "active").sort((a, b) => a.name.localeCompare(b.name));
  const spotBy = new Map(lastSpots.map((s) => [s.member_id, s]));
  const weekOptions = weekRows.filter((m) => !m.cancelled).sort((a, b) => a.meets_on.localeCompare(b.meets_on));
  // Admins see every chapter's waiting sign-ups; leaders see their own chapter's.
  // Only admins approve new accounts.
  const pending = admin ? (await allMembers(true)).filter((p) => p.status === "pending") : [];
  const chapterAdds = admin ? await chapterAddRequests() : [];
  const allActive = people.filter((p) => p.status === "active");
  const counts = Object.fromEntries(PAYMENT_STATUSES.map((s) => [s, allActive.filter((p) => p.payment_status === s).length]));
  const active = statusFilter && PAYMENT_STATUSES.includes(statusFilter as never) ? allActive.filter((p) => p.payment_status === statusFilter) : allActive;
  const attBy = new Map(att.map((a) => [a.member_id, a]));
  const [memberships, totals] = admin
    ? await Promise.all([membershipsFor(active.map((p) => p.id)), paymentTotals(active.map((p) => p.id))])
    : [[], []];
  const paidBy = new Map(totals.map((t) => [t.member_id, t]));
  const glance = admin ? await membersAtAGlance(showAll ? null : filter) : [];
  const deactivations = admin ? await deactivationRequests() : [];
  const filterName = showAll ? "All chapters" : chapters.find((c) => c.id === filter)?.name ?? filter;
  const chapterName = (id: string) => chapters.find((c) => c.id === id)?.name ?? id;
  const small = `${inputClass} mt-0 py-2 text-sm`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        {admin && <Link href="/members/lead/month" className="flex flex-1 flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] bg-navy px-6 py-4 text-white">
          <span><span className="font-bold">Plan a month</span> <span className="text-white/75">· book, weekly files and meetings, with a checklist of what’s missing</span></span>
          <span className="font-bold">Open →</span>
        </Link>}
        {admin && <Link href="/members/materials" className="flex items-center gap-2 rounded-[var(--radius-panel)] border-2 border-faint px-6 py-4 font-bold text-navy hover:border-navy">
          Upload standing docs →
        </Link>}
        <Link href="/members" className="flex items-center gap-2 rounded-[var(--radius-panel)] border-2 border-faint px-6 py-4 font-bold text-navy hover:border-navy">
          Preview as member →
        </Link>
      </div>
      {chapterAdds.length > 0 && (
        <Card urgent eyebrow="Waiting on you" title={`Added to a chapter (${chapterAdds.length})`}>
          <ul className="divide-y divide-faint">
            {chapterAdds.map((r) => (
              <li key={`${r.member_id}-${r.chapter_id}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <p><span className="font-bold">{r.name}</span> <span className="text-navy/60">· {r.email} · to {chapterName(r.chapter_id)} · by {r.requested_by ?? "a leader"}</span></p>
                <div className="flex gap-2">
                  <form action={decideChapterAdd}><input type="hidden" name="id" value={r.member_id} /><input type="hidden" name="chapter" value={r.chapter_id} /><input type="hidden" name="decision" value="approve" />
                    <button className="rounded-full bg-tealink px-4 py-2 text-sm font-bold text-white">Approve</button></form>
                  <form action={decideChapterAdd}><input type="hidden" name="id" value={r.member_id} /><input type="hidden" name="chapter" value={r.chapter_id} /><input type="hidden" name="decision" value="deny" />
                    <button className="rounded-full border-2 border-navy/20 px-4 py-2 text-sm font-bold text-navy hover:border-navy">Turn down</button></form>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {deactivations.length > 0 && (
        <Card urgent eyebrow="Waiting on you" title={`Deactivation requests (${deactivations.length})`}>
          <ul className="divide-y divide-faint">
            {deactivations.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <p><span className="font-bold">{d.name}</span> <span className="text-navy/60">· {chapterName(d.chapter_id)} · asked by {d.requested_by ?? "a leader"}</span></p>
                <div className="flex gap-2">
                  <form action={setMemberStatus}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="status" value="inactive" />
                    <button className="rounded-full bg-redink px-4 py-2 text-sm font-bold text-white">Approve: deactivate</button></form>
                  <form action={rejectDeactivation}><input type="hidden" name="id" value={d.id} />
                    <button className="rounded-full border-2 border-navy/20 px-4 py-2 text-sm font-bold text-navy hover:border-navy">Keep active</button></form>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {admin && glance.length > 0 && <MembersGlance rows={glance} chapterName={chapterName} />}
      {pending.length > 0 && (
        <Card urgent eyebrow="Waiting on you" title={`Approve new accounts (${pending.length})`}>
          <ul className="divide-y divide-faint">
            {pending.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <p><span className="font-bold">{p.name}</span> <span className="text-navy/60">· {p.email}{p.phone ? ` · ${p.phone}` : ""}{p.business ? ` · ${p.business}` : ""} · {chapterName(p.chapter_id)}</span></p>
                <div className="flex flex-wrap items-center gap-2">
                  <form action={setMemberStatus} className="flex items-center"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="active" />
                    <button className="h-10 rounded-full bg-tealink px-5 text-sm font-bold leading-none text-white hover:brightness-110">Approve</button></form>
                  <form action={setMemberStatus} className="flex items-center gap-2"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="denied" />
                    <input name="reason" placeholder="Reason (leaders only)" aria-label="Reason for declining"
                      className="h-10 w-48 rounded-full border-2 border-faint bg-white px-4 text-sm text-navy focus:border-blue focus:outline-none" />
                    <button className="h-10 rounded-full border-2 border-red px-5 text-sm font-bold leading-none text-redink hover:bg-red hover:text-white">Decline</button></form>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {pendingEvts.length > 0 && (
        <Card urgent eyebrow="Waiting on you" title={`Review submitted events (${pendingEvts.length})`}>
          <ul className="divide-y divide-faint">
            {pendingEvts.map((e) => (
              <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                <div>
                  <p className="font-bold">{e.title}</p>
                  <p className="text-sm text-navy/60">
                    {e.event_type} · {fmtDate(e.meets_on)}
                    {e.location ? ` · ${e.location}` : ""}
                    {e.submitter_name ? ` · submitted by ${e.submitter_name}` : ""}
                  </p>
                  {e.description && <p className="mt-1 text-sm text-navy/70">{e.description}</p>}
                </div>
                <div className="flex gap-2">
                  <form action={approveEvent}>
                    <input type="hidden" name="id" value={e.id} />
                    <button className="rounded-full bg-tealink px-4 py-2 text-sm font-bold text-white">Approve</button>
                  </form>
                  <form action={rejectEvent}>
                    <input type="hidden" name="id" value={e.id} />
                    <button className="rounded-full border-2 border-faint px-4 py-2 text-sm font-bold text-navy hover:border-redink">Decline</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {admin && (
        <Card eyebrow="Admin" title="Chapter launch status">
          <p className="mb-4 text-sm text-navy/65">
            Pre-launch: new members pay their first month when they join, and it covers the launch month. Launching starts everyone’s monthly billing one month after launch day.
          </p>
          <ul className="divide-y divide-faint">
            {chapters.map((c) => {
              const st = states.find((x) => x.chapter_id === c.id);
              const live = st?.status === "launched";
              return (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span>
                    <span className="font-bold">{c.name}</span>{" "}
                    <span className={`ml-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${live ? "bg-tealink text-white" : "bg-wash text-navy"}`}>
                      {live ? `Launched${st?.launched_on ? ` ${fmtDate(st.launched_on, { month: "short", day: "numeric", year: "numeric" })}` : ""}` : "Pre-launch"}
                    </span>
                  </span>
                  <ActionForm action={launchChapter}>
                    <input type="hidden" name="chapter" value={c.id} />
                    {live && <input type="hidden" name="undo" value="1" />}
                    <Submit variant={live ? "outline" : "red"} className="px-4 py-2 text-xs">{live ? "Set back to pre-launch" : "Launch chapter"}</Submit>
                  </ActionForm>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {admin && denied.length > 0 && (
        <Card eyebrow="Admin" title={`Declined (${denied.length}) · blocked from guest check-in in every chapter`}>
          <ul className="divide-y divide-faint text-sm">
            {denied.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <span>
                  <span className="font-bold">{d.name}</span> <span className="text-navy/60">· {d.email}{d.phone ? ` · ${d.phone}` : ""} · {chapterName(d.chapter_id)}</span>
                  {(d.denied_reason || d.denied_by_name) && <span className="block text-xs text-navy/60">{[d.denied_reason, d.denied_by_name && `by ${d.denied_by_name}`].filter(Boolean).join(" · ")}</span>}
                </span>
                <form action={setMemberStatus}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="status" value="pending" />
                  <button className="text-xs font-bold text-blue hover:underline">Undo, back to waiting</button></form>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card eyebrow="Roster" title="Add a member">
        <p className="mb-4 text-sm text-navy/65">Puts them on this chapter’s roster now, so you can check them in. When they sign up with the same email, the account becomes theirs.</p>
        <ActionForm action={addMember} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" resetOnSuccess>
          <Field label="First name" name="first_name" required />
          <Field label="Last name" name="last_name" required />
          <Field label="Email" name="email" type="email" required />
          <Field label="Phone" name="phone" type="tel" />
          <Field label="Business" name="business" />
          <div className="flex items-end"><Submit variant="navy">Add member</Submit></div>
        </ActionForm>
      </Card>

      <Card
        eyebrow={`${allActive.length} members · ${filterName}`}
        title="Members, seats and attendance"
        action={
          admin ? (
            <form className="flex items-center gap-2">
              <label htmlFor="chapter-filter" className="sr-only">Filter by chapter</label>
              <select id="chapter-filter" name="chapter" defaultValue={filter} className={`${small} w-56`}>
                <option value="all">All chapters</option>
                {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button className="rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-blue">Filter</button>
            </form>
          ) : undefined
        }
      >
        {admin && (
          <div className="mb-4 flex flex-wrap gap-2">
            <Link href={`?chapter=${filter}`} className={`rounded-full px-3 py-1.5 text-xs font-bold ${!statusFilter ? "bg-navy text-white" : "bg-wash text-navy"}`}>
              All · {allActive.length}
            </Link>
            {PAYMENT_STATUSES.map((s) => (
              <Link key={s} href={`?chapter=${filter}&status=${encodeURIComponent(s)}`}
                className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusFilter === s ? "bg-navy text-white" : s === "past due" && counts[s] ? "bg-red/10 text-redink" : "bg-wash text-navy"}`}>
                {PAYMENT_LABELS[s]} · {counts[s]}
              </Link>
            ))}
          </div>
        )}
        {showAll ? (() => {
          // Group members by chapter_id for collapsible sections
          const byChapter = new Map<string, typeof active>();
          for (const p of active) {
            const cid = p.chapter_id;
            if (!byChapter.has(cid)) byChapter.set(cid, []);
            byChapter.get(cid)!.push(p);
          }
          return (
            <div className="space-y-2">
              {[...byChapter.entries()].map(([cid, cMembers]) => (
                <details key={cid} open className="group rounded-xl border border-faint overflow-hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-wash px-5 py-3 hover:bg-faint/60 transition-colors select-none">
                    <span className="font-bold text-navy">{chapterName(cid)}</span>
                    <span className="flex items-center gap-3">
                      <span className="rounded-full bg-navy/10 px-2.5 py-0.5 text-xs font-bold text-navy/70">{cMembers.length} member{cMembers.length !== 1 ? "s" : ""}</span>
                      <svg className="w-4 h-4 text-navy/50 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                    </span>
                  </summary>
                  <ul className="divide-y divide-faint">
                    {cMembers.map((p, i) => {
                      const mine = memberships.filter((x) => x.member_id === p.id);
                      return (
                        <li key={p.id} className="mx-3 my-3 overflow-hidden rounded-2xl border border-faint pb-4">
                          <div className={`mb-3 px-5 py-3 ${i % 2 ? "bg-blue" : "bg-navy"}`}>
                            <Link href={`/members/lead/member/${p.id}`} className="text-lg font-bold text-white hover:underline">{p.name}</Link>
                            <p className="text-sm text-white/80">{p.email}</p>
                          </div>
                          <div className="flex flex-wrap items-start justify-between gap-3 px-5">
                            <div />
                            <div className="flex items-center gap-4">
                              {p.id !== me.id && (
                                <form action={setMemberStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="inactive" />
                                  <button className="text-xs font-bold text-redink hover:underline">{admin ? "Deactivate" : "Ask to deactivate"}</button></form>
                              )}
                            </div>
                          </div>
                          <div className="mt-3 grid items-start gap-3 px-5 md:grid-cols-2 xl:grid-cols-3">
                            {admin && (
                              <form action={setRole} className="flex items-end gap-2">
                                <input type="hidden" name="id" value={p.id} />
                                <label className="min-w-0 flex-1 text-xs font-bold uppercase tracking-wider text-navy/55">
                                  Access
                                  <select key={`role-${p.id}-${p.role}`} name="role" defaultValue={p.role} className={`${small} mt-1 w-full normal-case tracking-normal`}>
                                    <option value="member">Member</option>
                                    <option value="leader">BusinessGPS Leadership</option>
                                    <option value="admin">Admin</option>
                                  </select>
                                </label>
                                <button className="shrink-0 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-blue">Set</button>
                              </form>
                            )}
                            {admin && (
                              <form action={setPaymentStatus} className="flex items-end gap-2">
                                <input type="hidden" name="id" value={p.id} />
                                <label className="min-w-0 flex-1 text-xs font-bold uppercase tracking-wider text-navy/55">
                                  Membership
                                  <span className="ml-1 normal-case tracking-normal">
                                    · {money(paidBy.get(p.id)?.total_cents ?? 0)} paid
                                    {p.paid_through ? ` · through ${fmtDate(p.paid_through)}` : paidBy.get(p.id)?.last_paid ? ` · last ${fmtDate(paidBy.get(p.id)!.last_paid!)}` : ""}
                                  </span>
                                  <select key={`pay-${p.id}-${p.payment_status}`} name="payment_status" defaultValue={p.payment_status} className={`${small} mt-1 w-full normal-case tracking-normal ${
                                    p.payment_status === "past due" ? "font-bold text-redink" : p.payment_status === "current" ? "font-bold text-tealink" : ""}`}>
                                    {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_LABELS[s]}</option>)}
                                  </select>
                                </label>
                                <button className="shrink-0 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-blue">Set</button>
                              </form>
                            )}
                            {admin && (
                              <div>
                                <form action={addToChapter} className="flex items-end gap-2">
                                  <input type="hidden" name="id" value={p.id} />
                                  <label className="min-w-0 flex-1 text-xs font-bold uppercase tracking-wider text-navy/55">
                                    Chapters
                                    <select name="chapter" defaultValue="" className={`${small} mt-1 w-full normal-case tracking-normal`}>
                                      <option value="" disabled>Add to a chapter…</option>
                                      {chapters.filter((c) => !mine.some((x) => x.chapter_id === c.id)).map((c) => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                      ))}
                                    </select>
                                  </label>
                                  <button className="shrink-0 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-blue">Add</button>
                                </form>
                                <ul className="mt-2 flex flex-wrap gap-2">
                                  {mine.map((x) => (
                                    <li key={x.chapter_id} className="flex items-center gap-1.5 rounded-full bg-wash px-3 py-1 text-xs font-semibold">
                                      {chapterName(x.chapter_id)}{x.seat ? ` · ${x.seat}` : ""}
                                      {mine.length > 1 && (
                                        <form action={removeFromChapter}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="chapter" value={x.chapter_id} />
                                          <button aria-label={`Remove from ${chapterName(x.chapter_id)}`} className="font-bold text-redink">×</button></form>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              ))}
            </div>
          );
        })() : (
        <ul className="divide-y divide-faint">
          {active.map((p, i) => {
            const a = attBy.get(p.id);
            const pct = a && a.held ? Math.round((a.attended / a.held) * 100) : null;
            const mine = memberships.filter((x) => x.member_id === p.id);
            return (
              <li key={p.id} className="my-3 overflow-hidden rounded-2xl border border-faint pb-4">
                <div className={`px-5 py-3 text-white ${i % 2 ? "bg-blue" : "bg-navy"}`}>
                  <Link href={`/members/lead/member/${p.id}${showAll ? "" : `?chapter=${filter}`}`} className="text-lg font-bold text-white hover:underline">{p.name}</Link>
                  <p className="text-sm text-white/80">{p.email}</p>
                </div>
                <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-3">
                  <div>
                    {!showAll && (() => {
                      const sp = spotBy.get(p.id);
                      const today = todayCentral();
                      // covered = had one in last 12 months, OR has one scheduled in next 12 months
                      const ago12 = new Date(today); ago12.setFullYear(ago12.getFullYear() - 1);
                      const ahead12 = new Date(today); ahead12.setFullYear(ahead12.getFullYear() + 1);
                      const ago12s = ago12.toISOString().slice(0, 10);
                      const ahead12s = ahead12.toISOString().slice(0, 10);
                      const hasRecent = !!(sp?.last_on && sp.last_on >= ago12s);
                      const hasScheduled = !!(sp?.next_on && sp.next_on <= ahead12s);
                      const green = hasRecent || hasScheduled;
                      // Red if member joined 120+ days ago with no spotlight ever scheduled
                      const ago120 = new Date(today); ago120.setDate(ago120.getDate() - 120);
                      const ago120s = ago120.toISOString().slice(0, 10);
                      const red = !green && !!(p.joined_on && p.joined_on <= ago120s);
                      const color = green ? "text-[#15803d]" : red ? "text-redink" : "text-blue";
                      const label = sp?.next_on
                        ? `Spotlight scheduled ${fmtDate(sp.next_on)}`
                        : sp?.last_on
                          ? `Last spotlight ${fmtDate(sp.last_on, { month: "short", day: "numeric", year: "numeric" })}`
                          : "No spotlight yet";
                      return <p className={`mt-1 text-xs font-bold ${color}`}>{label}</p>;
                    })()}
                  </div>
                  <div className="flex items-center gap-4">
                    {!showAll && <p className={`text-sm font-bold ${pct !== null && pct < 75 ? "text-redink" : "text-navy"}`}>
                      Attendance: {pct === null ? "—" : `${pct}% (${a!.attended}/${a!.held})`}
                    </p>}
                    {p.id !== me.id && (
                      <form action={setMemberStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="inactive" />
                        <button className="text-xs font-bold text-redink hover:underline">{admin ? "Deactivate" : "Ask to deactivate"}</button></form>
                    )}
                  </div>
                </div>

                <div className="mt-3 grid items-start gap-3 px-5 md:grid-cols-2 xl:grid-cols-3">
                  {!showAll && <form action={setSeat} className="flex items-end gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="chapter" value={filter} />
                    <details className="min-w-0 flex-1 text-xs font-bold uppercase tracking-wider text-navy/55">
                      <summary className="cursor-pointer">Seats in this chapter: <span className="normal-case tracking-normal text-navy">{(p.seats ?? (p.seat ? [p.seat] : [])).join(", ") || "none"}</span></summary>
                      <div key={`seats-${p.id}-${(p.seats ?? []).join("|")}`} className="mt-2 grid gap-1 normal-case tracking-normal">
                        {SEAT_NAMES.map((s) => (
                          <label key={s} className="flex items-center gap-2 text-sm font-semibold text-navy">
                            <input type="checkbox" name="seat" value={s} defaultChecked={(p.seats ?? [p.seat]).includes(s)} /> {s}
                          </label>
                        ))}
                      </div>
                    </details>
                    <button className="shrink-0 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-blue">Set</button>
                  </form>}

                  {admin && (
                    <form action={setRole} className="flex items-end gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <label className="min-w-0 flex-1 text-xs font-bold uppercase tracking-wider text-navy/55">
                        Access
                        <select key={`role-${p.id}-${p.role}`} name="role" defaultValue={p.role} className={`${small} mt-1 w-full normal-case tracking-normal`}>
                          <option value="member">Member</option>
                          <option value="leader">BusinessGPS Leadership</option>
                          <option value="admin">Admin</option>
                        </select>
                      </label>
                      <button className="shrink-0 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-blue">Set</button>
                    </form>
                  )}

                  {admin && (
                    <form action={setPaymentStatus} className="flex items-end gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <label className="min-w-0 flex-1 text-xs font-bold uppercase tracking-wider text-navy/55">
                        Membership
                        <span className="ml-1 normal-case tracking-normal">
                          · {money(paidBy.get(p.id)?.total_cents ?? 0)} paid
                          {p.paid_through ? ` · through ${fmtDate(p.paid_through)}` : paidBy.get(p.id)?.last_paid ? ` · last ${fmtDate(paidBy.get(p.id)!.last_paid!)}` : ""}
                        </span>
                        <select key={`pay-${p.id}-${p.payment_status}`} name="payment_status" defaultValue={p.payment_status} className={`${small} mt-1 w-full normal-case tracking-normal ${
                          p.payment_status === "past due" ? "font-bold text-redink" : p.payment_status === "current" ? "font-bold text-tealink" : ""}`}>
                          {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_LABELS[s]}</option>)}
                        </select>
                      </label>
                      <button className="shrink-0 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-blue">Set</button>
                    </form>
                  )}

                  {admin && (
                    <div>
                      <form action={addToChapter} className="flex items-end gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <label className="min-w-0 flex-1 text-xs font-bold uppercase tracking-wider text-navy/55">
                          Chapters
                          <select name="chapter" defaultValue="" className={`${small} mt-1 w-full normal-case tracking-normal`}>
                            <option value="" disabled>Add to a chapter…</option>
                            {chapters.filter((c) => !mine.some((x) => x.chapter_id === c.id)).map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </label>
                        <button className="shrink-0 rounded-full bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-blue">Add</button>
                      </form>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {mine.map((x) => (
                          <li key={x.chapter_id} className="flex items-center gap-1.5 rounded-full bg-wash px-3 py-1 text-xs font-semibold">
                            {chapterName(x.chapter_id)}{x.seat ? ` · ${x.seat}` : ""}
                            {mine.length > 1 && (
                              <form action={removeFromChapter}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="chapter" value={x.chapter_id} />
                                <button aria-label={`Remove from ${chapterName(x.chapter_id)}`} className="font-bold text-redink">×</button></form>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        )}
      </Card>

      <div id="spotlights" className="scroll-mt-24" />
      <Card eyebrow={`Spotlights · ${chapterName(spotChapter)}`} title="Schedule spotlights">
        {admin && (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-bold text-navy/70">Chapter:</span>
            {chapters.filter((c) => c.name !== "TBD").map((c) => (
              <Link key={c.id} scroll={false} href={`/members/lead?${new URLSearchParams({ ...(requested ? { chapter: requested } : {}), ...(statusFilter ? { status: statusFilter } : {}), spot: c.id })}#spotlights`}
                className={`rounded-full px-3 py-1 font-bold ${c.id === spotChapter ? "bg-navy text-white" : "bg-faint text-navy hover:bg-navy/10"}`}>{c.name}</Link>
            ))}
          </div>
        )}
        <ActionForm action={addSpotlight} className="grid gap-4 md:grid-cols-4" resetOnSuccess>
          <Select label="Meeting" name="meeting" defaultValue="" required>
            <option value="" disabled>Pick a meeting</option>
            {spotMeetings.map((m) => (
              <option key={m.id} value={m.id}>{fmtDate(m.meets_on)}{m.title === LAUNCH_PHASE ? " · Launch Phase" : ""}</option>
            ))}
          </Select>
          <Select label="Member" name="member" defaultValue="" required>
            <option value="" disabled>Pick a member</option>
            {spotMembers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <Select label="Format" name="format" defaultValue="">
            <option value="">Not chosen yet</option>
            {SPOTLIGHT_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
          </Select>
          <div className="flex items-end"><Submit variant="navy">Add spotlight</Submit></div>
        </ActionForm>
        <ul className="mt-5 divide-y divide-faint border-t border-faint text-sm">
          {spots.map((s) => (
            <li key={`${s.meeting_id}-${s.member_id}`} className="flex items-center justify-between gap-3 py-2.5">
              <span><span className="font-bold">{fmtDate(s.meets_on)}</span> · {s.name}{s.format ? <span className="text-navy/60"> · {s.format}</span> : null}</span>
              <form action={removeSpotlight}><input type="hidden" name="meeting" value={s.meeting_id} /><input type="hidden" name="member" value={s.member_id} />
                <button className="text-xs font-bold text-redink hover:underline">Remove</button></form>
            </li>
          ))}
          {!spots.length && <li className="py-2.5 text-navy/60">No upcoming spotlights scheduled.</li>}
        </ul>
      </Card>

      <Card eyebrow={`${refs.length} referrals · ${money(refs.filter((r) => r.status === "won").reduce((s, r) => s + (r.value_cents ?? 0), 0))} closed`} title="Chapter referrals">
        {refs.length ? (
          <ul className="divide-y divide-faint">
            {refs.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span><span className="font-bold">{r.from_name}</span> → <span className="font-bold">{r.to_name}</span> · {r.contact_name} <span className="text-navy/55">· {fmtDate(r.created_at)}</span></span>
                <span className={`font-bold capitalize ${r.status === "won" ? "text-tealink" : "text-navy/70"}`}>{r.status}{r.status === "won" && r.value_cents ? ` · ${money(r.value_cents)}` : ""}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-navy/60">No referrals logged in this chapter yet.</p>}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card eyebrow="Calendar" title="Add or edit a meeting">
          <p className="mb-4 text-sm text-navy/65">Same date overwrites that meeting. “Work before the meeting” shows on every member’s home page.</p>
          <ActionForm action={saveMeeting} className="space-y-4" resetOnSuccess>
            <input type="hidden" name="chapter" value={viewChapter} />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date" name="meets_on" type="date" required />
              <Field label="Focus" name="focus" placeholder="Focus10 · Associations" />
              <Select label="Week of month" name="week" defaultValue="">
                <option value="">—</option>
                {[1,2,3,4,5].map((w) => <option key={w} value={w}>Week {w}{w === 3 ? " · Spotlights" : ""}</option>)}
              </Select>
            </div>
            <Field label="Title" name="title" required />
            <TextArea label="What it’s about" name="summary" />
            <TextArea label="Work before the meeting" name="prep" />
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="cancelled" /> No meeting this week</label>
            <Submit variant="navy">Save meeting</Submit>
          </ActionForm>
          <ul className="mt-6 divide-y divide-faint border-t border-faint text-sm">
            {meetings.map((m) => (
              <li key={m.id} className={`py-2.5 ${m.cancelled ? "text-navy/45" : ""}`}><span className="font-bold">{fmtDate(m.meets_on)}</span> · {m.title}</li>
            ))}
          </ul>
        </Card>

        <Card eyebrow="Chapter news" title="Post an announcement, event or giveback">
          <ActionForm action={savePost} className="space-y-4" resetOnSuccess>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Type" name="kind" defaultValue="announcement">
                <option value="announcement">Announcement</option>
                <option value="event">Special event</option>
                <option value="giveback">Giveback program</option>
                <option value="news">What’s happening</option>
              </Select>
              <Field label="Event date" hint="(optional)" name="event_on" type="date" />
            </div>
            <Field label="Title" name="title" required />
            <TextArea label="Message" name="body" required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Location" hint="(optional)" name="location" />
              <Field label="Link" hint="(optional)" name="link" type="url" />
            </div>
            <div className="flex flex-wrap gap-5 text-sm font-semibold">
              <label className="flex items-center gap-2"><input type="checkbox" name="pinned" /> Pin to top</label>
              {admin && <label className="flex items-center gap-2"><input type="checkbox" name="scope" value="all" /> All chapters</label>}
            </div>
            <Submit>Post</Submit>
          </ActionForm>
          <ul className="mt-6 divide-y divide-faint border-t border-faint text-sm">
            {feed.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <span><span className="font-bold">{p.title}</span> <span className="text-navy/55">· {p.kind}</span></span>
                <form action={deletePost}><input type="hidden" name="id" value={p.id} /><button className="text-xs font-bold text-redink hover:underline">Delete</button></form>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card eyebrow="Book of the month" title={book ? `Now showing: ${book.title}` : "No book this month"}
        action={admin ? <Link href="/members/lead/month" className="rounded-full bg-navy px-5 py-2.5 text-sm font-bold text-white">Plan a month</Link> : undefined}>
        <p className="text-sm text-navy/65">Books, weekly files and meetings are set month by month in Plan a month. Each book only shows during its own month.</p>
      </Card>

      <Card eyebrow="Materials" title="Upload a month at once">
        <BulkUpload />
        <p className="mt-3 text-xs text-navy/55">
          Names decide where files go: a date like 2027-01-07 puts it on that week; “Facilitator”, “Cheat sheet” or “Huddle” makes it leaders-only; anything else goes to every member. Weekly files unlock for leaders and members on the 20th of the month before.
        </p>
      </Card>

      <Card eyebrow="Materials" title="Upload a single file">
        <ActionForm action={uploadMaterial} className="grid gap-4 md:grid-cols-2" resetOnSuccess>
          <Field label="File" hint="(PDF or audio, up to 4 MB)" name="file" type="file" accept=".pdf,.mp3,.m4a,.docx,.pptx" required />
          <Field label="Title" name="title" required />
          <Select label="For which week?" name="meeting" defaultValue="">
            <option value="">Not tied to a week (monthly or reference)</option>
            {weekOptions.map((m) => <option key={m.id} value={m.id}>{fmtDate(m.meets_on)} · {m.title}</option>)}
          </Select>
          <Field label="Month" hint="(optional)" name="month" placeholder="January 2027" />
          <Field label="Note" hint="(optional)" name="note" />
          <fieldset className="md:col-span-2">
            <legend className="text-sm font-semibold">Who sees it</legend>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="audience" value="all" /> Every member</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="audience" value="leaders" /> All leadership</label>
              {SEAT_NAMES.map((s) => <label key={s} className="flex items-center gap-2"><input type="checkbox" name="audience" value={s} /> {s}</label>)}
              {admin && <label className="flex items-center gap-2 font-bold"><input type="checkbox" name="scope" value="all" /> All chapters</label>}
            </div>
          </fieldset>
          <div className="md:col-span-2"><Submit variant="navy">Upload</Submit></div>
        </ActionForm>
        <ul className="mt-6 divide-y divide-faint border-t border-faint text-sm">
          {files.filter((f) => {
            // Leaders see the docs for their own seats, this month and last month only. Admins see everything.
            if (admin) return true;
            if (!canSeeMaterial(f.audience, me)) return false;
            const key = (f.meets_on ? String(f.meets_on).slice(0, 7) : bookMonthKey(f.month ?? "")) ?? "";
            return !key || key >= addMonths(todayCentral().slice(0, 7), -1);
          }).map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <span><a href={`/members/files/${f.id}`} className="font-bold text-blue hover:underline">{f.title}</a> <span className="text-navy/55">· {f.meets_on ? `${fmtDate(f.meets_on)} · ` : ""}{f.audience.join(", ")}{!f.chapter_id ? " · all chapters" : ""}</span></span>
              {(admin || f.chapter_id) && <form action={deleteMaterial}><input type="hidden" name="id" value={f.id} /><button className="text-xs font-bold text-redink hover:underline">Delete</button></form>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

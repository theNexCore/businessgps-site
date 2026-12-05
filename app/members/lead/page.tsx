import { requireLeader } from "@/lib/members/dal";
import { chapterAttendance, chapterMembers, materialsList, posts, upcomingMeetings } from "@/lib/members/queries";
import { deleteMaterial, deletePost, saveMeeting, savePost, setMemberStatus, setRole, setSeat, uploadMaterial } from "@/lib/members/leader-actions";
import { SEATS } from "@/lib/members/seats";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { Card, Field, Select, TextArea, fmtDate, inputClass } from "@/components/members/fields";

export const metadata = { title: "Leadership" };

export default async function LeadPage() {
  const me = await requireLeader();
  const admin = me.role === "admin";
  const [people, att, meetings, feed, files] = await Promise.all([
    chapterMembers(me.chapter_id, true),
    chapterAttendance(me.chapter_id),
    upcomingMeetings(me.chapter_id, 10),
    posts(me.chapter_id, 30),
    materialsList(me.chapter_id),
  ]);
  const pending = people.filter((p) => p.status === "pending");
  const active = people.filter((p) => p.status === "active");
  const attBy = new Map(att.map((a) => [a.member_id, a]));
  const small = `${inputClass} mt-0 py-2 text-sm`;

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <Card eyebrow="Waiting on you" title={`Approve new accounts (${pending.length})`}>
          <ul className="divide-y divide-faint">
            {pending.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <p><span className="font-bold">{p.name}</span> <span className="text-navy/60">· {p.email}{p.business ? ` · ${p.business}` : ""}</span></p>
                <div className="flex gap-2">
                  <form action={setMemberStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="active" />
                    <button className="rounded-full bg-tealink px-4 py-2 text-sm font-bold text-white">Approve</button></form>
                  <form action={setMemberStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="inactive" />
                    <button className="rounded-full border-2 border-faint px-4 py-2 text-sm font-bold text-navy hover:border-redink">Decline</button></form>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card eyebrow={`${active.length} active`} title="Members, seats and attendance">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-navy/55">
              <tr><th className="py-2">Member</th><th>Attendance</th><th>Seat</th>{admin && <th>Access</th>}<th></th></tr>
            </thead>
            <tbody className="divide-y divide-faint">
              {active.map((p) => {
                const a = attBy.get(p.id);
                const pct = a && a.held ? Math.round((a.attended / a.held) * 100) : null;
                return (
                  <tr key={p.id}>
                    <td className="py-3"><p className="font-bold">{p.name}</p><p className="text-navy/55">{p.email}</p></td>
                    <td className={pct !== null && pct < 75 ? "font-bold text-redink" : "font-bold"}>{pct === null ? "—" : `${pct}% (${a!.attended}/${a!.held})`}</td>
                    <td>
                      <form action={setSeat} className="flex gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <select name="seat" defaultValue={p.seat ?? ""} aria-label={`Seat for ${p.name}`} className={small}>
                          <option value="">No seat</option>
                          {SEATS.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
                        </select>
                        <button className="rounded-full bg-navy px-3 py-1.5 text-xs font-bold text-white">Set</button>
                      </form>
                    </td>
                    {admin && (
                      <td>
                        <form action={setRole} className="flex gap-2">
                          <input type="hidden" name="id" value={p.id} />
                          <select name="role" defaultValue={p.role} aria-label={`Access for ${p.name}`} className={small}>
                            <option value="member">Member</option><option value="leader">Leader</option><option value="admin">Admin</option>
                          </select>
                          <button className="rounded-full bg-navy px-3 py-1.5 text-xs font-bold text-white">Set</button>
                        </form>
                      </td>
                    )}
                    <td className="text-right">
                      {p.id !== me.id && (
                        <form action={setMemberStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="inactive" />
                          <button className="text-xs font-bold text-redink hover:underline">Deactivate</button></form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card eyebrow="Calendar" title="Add or edit a meeting">
          <p className="mb-4 text-sm text-navy/65">Same date overwrites that meeting. “Work before the meeting” shows on every member’s home page.</p>
          <ActionForm action={saveMeeting} className="space-y-4" resetOnSuccess>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date" name="meets_on" type="date" required />
              <Field label="Focus" name="focus" placeholder="Focus10 · Associations" />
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

      <Card eyebrow="Materials" title="Upload a file">
        <ActionForm action={uploadMaterial} className="grid gap-4 md:grid-cols-2" resetOnSuccess>
          <Field label="File" hint="(PDF or audio, up to 4 MB)" name="file" type="file" accept=".pdf,.mp3,.m4a,.docx,.pptx" required />
          <Field label="Title" name="title" required />
          <Field label="Month" hint="(optional)" name="month" placeholder="January 2027" />
          <Field label="Note" hint="(optional)" name="note" />
          <fieldset className="md:col-span-2">
            <legend className="text-sm font-semibold">Who sees it</legend>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="audience" value="all" /> Every member</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="audience" value="leaders" /> All leadership</label>
              {SEATS.map((s) => <label key={s.name} className="flex items-center gap-2"><input type="checkbox" name="audience" value={s.name} /> {s.name}</label>)}
              {admin && <label className="flex items-center gap-2 font-bold"><input type="checkbox" name="scope" value="all" /> All chapters</label>}
            </div>
          </fieldset>
          <div className="md:col-span-2"><Submit variant="navy">Upload</Submit></div>
        </ActionForm>
        <ul className="mt-6 divide-y divide-faint border-t border-faint text-sm">
          {files.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <span><a href={`/members/files/${f.id}`} className="font-bold text-blue hover:underline">{f.title}</a> <span className="text-navy/55">· {f.audience.join(", ")}{!f.chapter_id ? " · all chapters" : ""}</span></span>
              {(admin || f.chapter_id) && <form action={deleteMaterial}><input type="hidden" name="id" value={f.id} /><button className="text-xs font-bold text-redink hover:underline">Delete</button></form>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

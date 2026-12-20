import Link from "next/link";
import { requireAdmin } from "@/lib/members/dal";
import { addMonths, bookForMonth, bookMonthKey, materialsList, meetingsInMonth, monthLabel, spotlightsBetween, todayCentral } from "@/lib/members/queries";
import { deleteMaterial, markSlotNA, saveBook, saveBookSummary, saveMeeting, uploadMaterial, unmarkSlotNA, uploadSlot } from "@/lib/members/leader-actions";
import { BookAudio } from "@/components/members/BookAudio";
import { VOICES } from "@/lib/members/book-audio";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { BulkUpload } from "@/components/members/BulkUpload";
import { BigUpload } from "@/components/members/BigUpload";
import { AudiencePicker } from "@/components/members/AudiencePicker";
import { Card, Field, TextArea, fmtDate } from "@/components/members/fields";
import type { MaterialRow } from "@/lib/members/db";

export const metadata = { title: "Plan a month" };
// Saving the summary makes the audio right after the response; give it room.
export const maxDuration = 300;

function audienceLabel(audience: string[]): string {
  if (audience.includes("all")) return "every member";
  if (audience.includes("leaders") && audience.length === 1) return "leaders only";
  // Specific seats — always include Chapter Lead implicitly, so just list the named seats.
  return audience.filter((a) => a !== "leaders").join(", ");
}

// The weekly docs, in meeting order. "handout" (Additional docs, for everyone) is optional.
const WEEK_DOCS = [
  { slot: "cover", label: "Cover sheet · Week at a glance", who: "All leadership" },
  { slot: "facilitator", label: "Facilitator's guide", who: "Chapter Lead · a summary of every doc for the week" },
  { slot: "welcome", label: "Welcome", who: "All leadership" },
  { slot: "intro", label: "Introduction", who: "Chapter Lead and Chapter Coach" },
  { slot: "teachable", label: "Coach's teachable point", who: "Chapter Coach and Chapter Lead" },
  { slot: "centerpiece", label: "Centerpiece", who: "Chapter Lead" },
  { slot: "clock", label: "Keeper of the Clock guide", who: "Chapter Lead, Chapter Coach and Keeper of the Clock" },
  { slot: "close", label: "Close", who: "All leadership" },
] as const;

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 py-2">
      <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${ok ? "bg-tealink" : "bg-redink"}`}>{ok ? "✓" : "!"}</span>
      <span className={ok ? "text-navy/70" : "font-semibold text-navy"}>{children}</span>
    </li>
  );
}

function FileList({ files }: { files: MaterialRow[] }) {
  if (!files.length) return <p className="text-sm text-navy/55">No files yet.</p>;
  return (
    <ul className="divide-y divide-faint text-sm">
      {files.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
          <span><a href={`/members/files/${f.id}`} className="font-bold text-blue hover:underline">{f.title}</a> <span className="text-navy/55">· {audienceLabel(f.audience)}</span></span>
          {f.chapter_id && <form action={deleteMaterial}><input type="hidden" name="id" value={f.id} /><button className="text-xs font-bold text-redink hover:underline">Delete</button></form>}
        </li>
      ))}
    </ul>
  );
}

function SlotRow({ label, hint, file, fields }: { label: string; hint: string; file?: MaterialRow; fields: Record<string, string | number> }) {
  const isNA = file?.filename === "__na__";
  return (
    <li className="grid gap-3 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:items-center">
      <div className="flex gap-3">
        <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${(file || isNA) ? "bg-tealink" : "bg-redink"}`}>{(file || isNA) ? "✓" : "!"}</span>
        <div>
          <p className="font-bold text-navy">{label}</p>
          <p className="text-sm text-navy/60">
            {isNA ? <span className="italic">Marked not applicable</span>
             : file ? <a href={`/members/files/${file.id}`} className="text-blue hover:underline">{file.filename}</a>
             : hint}
          </p>
        </div>
      </div>
      {isNA ? (
        <ActionForm action={unmarkSlotNA} className="flex flex-wrap items-center gap-2">
          {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <span className="rounded-full bg-tealink/15 px-2 py-0.5 text-xs font-bold text-tealink">N/A</span>
          <Submit variant="outline" className="px-4 py-2">Clear N/A</Submit>
        </ActionForm>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <ActionForm action={uploadSlot} className="flex flex-wrap items-center gap-2">
            {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <input name="file" type="file" accept=".pdf,.docx,.pptx" required className="min-w-0 flex-1 text-sm" />
            <Submit variant={file ? "outline" : "navy"} className="px-4 py-2">{file ? "Replace" : "Upload"}</Submit>
          </ActionForm>
          <ActionForm action={markSlotNA} className="contents">
            {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <Submit variant="outline" className="px-3 py-2 text-xs">N/A</Submit>
          </ActionForm>
        </div>
      )}
    </li>
  );
}

export default async function MonthPlanner({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const me = await requireAdmin();
  const thisMonth = todayCentral().slice(0, 7);
  // Plan any month from this one through the end of the curriculum.
  const tabs: string[] = [];
  for (let t = thisMonth; t <= "2029-12"; t = addMonths(t, 1)) tabs.push(t);
  const { m } = await searchParams;
  const key = m && /^\d{4}-\d{2}$/.test(m) ? m : tabs[1];
  const label = monthLabel(key);
  const [meetings, book, files, spots] = await Promise.all([
    meetingsInMonth(me.chapter_id, key),
    bookForMonth(me.chapter_id, key),
    materialsList(me.chapter_id),
    spotlightsBetween(me.chapter_id, `${key}-01`, `${addMonths(key, 1)}-01`),
  ]);
  const held = meetings.filter((x) => !x.cancelled);
  const ids = new Set(meetings.map((x) => x.id));
  const weekFiles = (id: number) => files.filter((f) => f.meeting_id === id);
  const monthFiles = files.filter((f) => !f.meeting_id && f.month && bookMonthKey(f.month) === key);
  const opens = key <= thisMonth ? "now" : `on ${fmtDate(`${addMonths(key, -1)}-20`, { month: "long", day: "numeric" })}`;
  const spotCount = spots.length;
  const slotFile = (slot: string, week?: number) =>
    files.find((f) => f.slot === slot && f.month === label && (week ? f.week === week : !f.week));
  // 4-4-5: the last month of each quarter (Mar, Jun, Sep, Dec) has a fifth week.
  const weekCount = Number(key.slice(5, 7)) % 3 === 0 ? 5 : 4;
  const weekDone = (w: number) => WEEK_DOCS.every((d) => !!slotFile(d.slot, w));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/members/lead" className="text-sm font-bold text-blue hover:underline">← Leadership</Link>
        <form className="flex items-center gap-2" action="/members/lead/month">
          <label htmlFor="month-pick" className="text-sm font-bold text-navy">Month you’re working on</label>
          <select id="month-pick" name="m" defaultValue={key} className="rounded-full border-2 border-navy/20 px-4 py-2 text-sm font-bold text-navy">
            {tabs.map((t) => <option key={t} value={t}>{monthLabel(t)}</option>)}
          </select>
          <button className="rounded-full bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-blue">Go</button>
        </form>
      </div>

      <Card eyebrow={`Members see this ${opens}`} title={`${label}: what's ready`}>
        <ul className="divide-y divide-faint">
          <Check ok={!!book}>{book ? <>Book of the month: <b>{book.title}</b></> : "Book of the month"}</Check>
          <Check ok={!!book?.summary_material_id}>Book summary attached to the book</Check>
          <Check ok={!!book?.audio_material_id && !!book?.audio_alt_material_id}>Book summary audio (both voices)</Check>
          <Check ok={!!slotFile("packet")}>Month at a glance</Check>
          <Check ok={held.length > 0}>{held.length ? `${held.length} meeting${held.length > 1 ? "s" : ""} on the calendar` : "Meetings on the calendar"}</Check>
          {Array.from({ length: weekCount }, (_, i) => i + 1).map((w) => {
            const missing = WEEK_DOCS.filter((d) => !slotFile(d.slot, w)).length;
            return <Check key={w} ok={!missing}>Week {w}: {missing ? `${missing} of ${WEEK_DOCS.length} docs missing` : "all docs ready"}</Check>;
          })}
          <Check ok={spotCount >= 3}>Spotlights scheduled: {spotCount} of 3</Check>
        </ul>
      </Card>

      {me.role === "admin" && (
      <Card eyebrow="Uploads · for every chapter" title={`What to upload for ${label}`}>
        <p className="mb-4 text-sm text-navy/65">
          One slot per file. Weekly files land on each chapter's own meeting that week. Uploading into a filled slot replaces it.
        </p>

        {/* Monthly section */}
        <section className="mb-4">
          <h3 className="flex items-center gap-2 border-b-2 border-faint px-1 py-2 font-bold text-navy">
            Monthly docs
          </h3>
          <ul className="mt-1 divide-y divide-faint pl-2">
            <SlotRow label="Book summary (PDF)" hint='The written summary. Becomes "Read our summary" on the book card.' file={slotFile("book-summary")}
              fields={{ slot: "book-summary", month: key, ...(book ? { book: book.id } : {}) }} />
            <SlotRow label="Month at a glance (PDF)" hint="For every member. Shows under Resources." file={slotFile("packet")} fields={{ slot: "packet", month: key }} />
            {book && (
              <li className="grid gap-3 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:items-center">
                <div className="flex gap-3">
                  <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${book.summary_text ? "bg-tealink" : "bg-redink"}`}>{book.summary_text ? "✓" : "!"}</span>
                  <div>
                    <p className="font-bold text-navy">Audio script (read by Jesse and Ava)</p>
                    <p className="text-sm text-navy/60">
                      {book.audio_status === "ready" ? "Both recordings are ready." : book.audio_status === "making" || book.audio_status === "queued" ? "Making the recordings…" : book.audio_status === "failed" ? `That didn't work: ${book.audio_error}` : "The narrative script. Upload it and ElevenLabs records it in both voices automatically."}
                    </p>
                  </div>
                </div>
                <ActionForm action={saveBookSummary} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="book" value={book.id} />
                  <input name="summary_doc" type="file" accept=".pdf,.docx,.txt,.md" required className="min-w-0 flex-1 text-sm" />
                  <Submit variant={book.summary_text ? "outline" : "navy"} className="px-4 py-2">{book.summary_text ? "Replace" : "Upload"}</Submit>
                </ActionForm>
              </li>
            )}
          </ul>
        </section>

        {/* Per-week sections */}
        {Array.from({ length: weekCount }, (_, i) => i + 1).map((w) => (
          <section key={w} className="mb-4">
            <h3 className="flex items-center gap-2 border-b-2 border-faint px-1 py-2 font-bold text-navy">
              Week {w}
              {weekDone(w) && <span className="ml-auto text-xs font-bold text-tealink">✓ ready</span>}
            </h3>
            <ul className="mt-1 divide-y divide-faint pl-2">
              {WEEK_DOCS.map((d) => (
                <SlotRow key={d.slot} label={d.label} hint={d.who} file={slotFile(d.slot, w)} fields={{ slot: d.slot, month: key, week: w }} />
              ))}
              <SlotRow label="Additional docs (if applicable)" hint="Everybody" file={slotFile("handout", w)} fields={{ slot: "handout", month: key, week: w }} />
            </ul>
          </section>
        ))}
      </Card>
      )}

      {me.role === "admin" && <Card eyebrow="Book of the month" title={book ? `${label}: ${book.title}` : `${label}: no book yet`}>
        <p className="mb-4 text-sm text-navy/65">
          This book only shows during {label}, so nothing else changes.{book ? ' To change it, tick "Replace it".' : ""} The book summary PDF is attached from the upload list above.
        </p>
        <ActionForm action={saveBook} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="month" value={key} />
          <Field label="Title" name="title" required defaultValue={book?.title ?? ""} />
          <Field label="Author" name="author" defaultValue={book?.author ?? ""} />
          <Field label="Discussion week" hint="(any date that week; each chapter shows its own meeting that week)" name="discuss_on" type="date" min={`${key}-01`} defaultValue={book?.discuss_on ?? ""} />
          <div className="md:col-span-2"><TextArea label="Why this book" name="why" defaultValue={book?.why ?? ""} /></div>
          <Field label="Kindle link" name="kindle_url" type="url" defaultValue={book?.kindle_url ?? ""} />
          <Field label="Order (paperback) link" name="paperback_url" type="url" defaultValue={book?.paperback_url ?? ""} />
          <Field label="Audible link" name="audible_url" type="url" defaultValue={book?.audible_url ?? ""} />
          <div className="flex flex-wrap items-center gap-5 md:col-span-2">
            {book && <label className="flex items-center gap-2 text-sm font-bold text-redink"><input type="checkbox" name="replace" /> Replace it</label>}
            <Submit variant="navy">{book ? "Save changes" : `Save ${label} book`}</Submit>
          </div>
        </ActionForm>
      </Card>}

      {me.role === "admin" && book && (
        <Card eyebrow="Book audio" title={book.audio_status === "ready" ? "Both audio versions are ready" : book.audio_status === "making" || book.audio_status === "queued" ? "Making the audio…" : "Audio script (read by Jesse and Ava)"}>
          {(book.audio_material_id || book.audio_alt_material_id) && <div className="-mt-5 mb-4"><BookAudio male={book.audio_material_id} female={book.audio_alt_material_id} maleDuration={book.audio_male_duration} femaleDuration={book.audio_female_duration} femaleName={(bookMonthKey(book.month) ?? "9999") < "2027-01" ? "Laura" : "Ava"} /></div>}
          {book.audio_status === "failed" && <p className="mb-4 rounded-xl bg-red/10 px-4 py-2.5 text-sm font-semibold text-redink">That didn't work: {book.audio_error}</p>}
          <p className="mb-3 text-sm text-navy/65">
            This is the narrative script, separate from the visible PDF summary above. Upload it (or paste it) and save: it goes to ElevenLabs automatically and comes back read twice, by {VOICES.male.name} and by {VOICES.female.name}. Members pick a voice on their home page. Takes a few minutes; saving again remakes both.
          </p>
          <ActionForm action={saveBookSummary} className="space-y-3">
            <input type="hidden" name="book" value={book.id} />
            <Field label="Upload the audio script" hint="(PDF, Word or text; or paste below)" name="summary_doc" type="file" accept=".pdf,.docx,.txt,.md" />
            <TextArea label="Or paste the script" name="summary_text" defaultValue={book.summary_text ?? ""} rows={10} />
            <Submit variant="navy">{book.summary_text ? "Save and remake Jesse + Ava audio" : "Save and make Jesse + Ava audio"}</Submit>
          </ActionForm>
          <div className="mt-6 border-t-2 border-faint pt-4">
            <p className="font-bold text-navy">Upload an audio file</p>
            <p className="mb-3 text-sm text-navy/65">Have your own recording (MP3, M4A or WAV, up to 200 MB)? Upload it here and it becomes this month’s book audio.</p>
            <BigUpload bookMonth={key} label="Upload audio" />
          </div>
        </Card>
      )}

      {me.role !== "admin" && book && (
        <Card eyebrow="Book of the month" title={`${label}: ${book.title}`}>
          <p className="text-sm text-navy/65">Set by headquarters. Members see this during {label}.</p>
          {book.why && <p className="mt-2 text-sm text-navy/80">{book.why}</p>}
        </Card>
      )}

      <Card eyebrow="Whole month" title="Member packet and monthly files">
        <FileList files={monthFiles} />
        <ActionForm action={uploadMaterial} className="mt-5 grid gap-4 md:grid-cols-2" resetOnSuccess>
          <input type="hidden" name="month" value={label} />
          <Field label="File" hint="(up to 4 MB)" name="file" type="file" accept=".pdf,.mp3,.m4a,.docx,.pptx" required />
          <Field label="Title" name="title" required placeholder={`${label} member packet`} />
          <div className="md:col-span-2"><AudiencePicker /></div>
          <div className="md:col-span-2"><Submit variant="navy">Upload</Submit></div>
        </ActionForm>
      </Card>

      {meetings.map((x) => (
        <Card key={x.id} eyebrow={fmtDate(x.meets_on, { weekday: "long", month: "long", day: "numeric" })} title={x.cancelled ? `${x.title} (no meeting)` : x.title}>
          <div className="grid gap-6 lg:grid-cols-2">
            <ActionForm action={saveMeeting} className="space-y-4">
              <input type="hidden" name="meets_on" value={x.meets_on} />
              <Field label="Title" name="title" required defaultValue={x.title} />
              <Field label="Focus" name="focus" defaultValue={x.focus ?? ""} placeholder="Focus10 · Associations" />
              <TextArea label="Work before the meeting" hint="(shows on every member's home page)" name="prep" defaultValue={x.prep ?? ""} />
              <TextArea label="What it's about" name="summary" defaultValue={x.summary ?? ""} />
              <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="cancelled" defaultChecked={x.cancelled} /> No meeting this week</label>
              <Submit variant="outline">Save this week</Submit>
            </ActionForm>
            <div>
              <p className="mb-2 text-sm font-bold text-navy">Files for this week</p>
              <FileList files={weekFiles(x.id)} />
              {spots.filter((s) => s.meeting_id === x.id).length > 0 && (
                <p className="mt-3 text-sm text-navy/70">Spotlights: {spots.filter((s) => s.meeting_id === x.id).map((s) => s.name).join(", ")}</p>
              )}
              <ActionForm action={uploadMaterial} className="mt-4 space-y-3" resetOnSuccess>
                <input type="hidden" name="meeting" value={x.id} />
                <Field label="Add a file" name="file" type="file" accept=".pdf,.mp3,.m4a,.docx,.pptx" required />
                <Field label="Title" name="title" required />
                <AudiencePicker />
                <Submit variant="navy">Upload</Submit>
              </ActionForm>
            </div>
          </div>
        </Card>
      ))}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card eyebrow="Calendar" title={`Add a ${label} meeting`}>
          <ActionForm action={saveMeeting} className="space-y-4" resetOnSuccess>
            <Field label="Date" name="meets_on" type="date" required min={`${key}-01`} max={`${key}-31`} />
            <Field label="Title" name="title" required />
            <Field label="Focus" name="focus" />
            <TextArea label="Work before the meeting" name="prep" />
            <Submit variant="navy">Add meeting</Submit>
          </ActionForm>
        </Card>
        <Card eyebrow="Upload a month at once" title="Drop all the files">
          <BulkUpload />
          <p className="mt-3 text-xs text-navy/55">
            A date in the file name (like {ids.size ? meetings[0].meets_on : `${key}-07`}) puts it on that week. "Facilitator", "Cheat sheet" or "Huddle" in the name makes it leaders-only.
          </p>
        </Card>
      </div>
    </div>
  );
}

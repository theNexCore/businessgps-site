"use server";

import { revalidatePath } from "next/cache";
import { sql, PAYMENT_STATUSES, type PaymentStatus } from "./db";
import { requireAdmin, requireLeader } from "./dal";
import { seatNames } from "./seats";
import { chapters } from "@/data/chapters";
import type { FormState } from "./auth-actions";

const clean = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
const orNull = (v: string) => (v ? v : null);
const done = () => revalidatePath("/members", "layout");

/* ---------- Members ---------- */

/**
 * Put a member on the roster before they sign up. They're active right away,
 * with no password; when they sign up with the same email, the account is theirs.
 */
export async function addMember(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireLeader();
  const first = clean(form.get("first_name"));
  const last = clean(form.get("last_name"));
  const email = clean(form.get("email")).toLowerCase();
  if (!first || !last || !email) return { error: "First name, last name and email are required." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That email doesn’t look right." };
  const existing = await sql<{ id: number }>`SELECT id FROM members WHERE lower(email) = ${email}`;
  if (existing[0]) {
    await sql`INSERT INTO member_chapters (member_id, chapter_id) VALUES (${existing[0].id}, ${me.chapter_id}) ON CONFLICT DO NOTHING`;
    done();
    return { ok: "They already had an account, so they’re now in this chapter too." };
  }
  await sql`
    WITH m AS (
      INSERT INTO members (email, name, business, phone, chapter_id, status)
      VALUES (${email}, ${`${first} ${last}`}, ${orNull(clean(form.get("business")))}, ${orNull(clean(form.get("phone")))}, ${me.chapter_id}, 'active')
      RETURNING id, chapter_id
    )
    INSERT INTO member_chapters (member_id, chapter_id) SELECT id, chapter_id FROM m`;
  done();
  return { ok: `${first} is on the roster. When they sign up with ${email}, it links to this account.` };
}

export async function setMemberStatus(form: FormData) {
  const me = await requireLeader();
  const id = Number(clean(form.get("id")));
  const status = clean(form.get("status"));
  if (!["active", "inactive", "pending"].includes(status)) return;
  await sql`
    UPDATE members SET status = ${status} WHERE id = ${id}
      AND (${me.role === "admin"} OR EXISTS (SELECT 1 FROM member_chapters WHERE member_id = ${id} AND chapter_id = ${me.chapter_id}))`;
  done();
}

export async function setSeat(form: FormData) {
  const me = await requireLeader();
  const id = Number(clean(form.get("id")));
  const seat = clean(form.get("seat"));
  if (seat && !seatNames.includes(seat)) return;
  // Seats belong to a chapter. Admins can set a seat in any chapter; leaders only in the one they're viewing.
  const requested = clean(form.get("chapter"));
  const chapter = me.role === "admin" && requested ? requested : me.chapter_id;
  // One person per seat per chapter, so clear whoever held it first.
  if (seat) await sql`UPDATE member_chapters SET seat = NULL WHERE chapter_id = ${chapter} AND seat = ${seat} AND member_id <> ${id}`;
  await sql`UPDATE member_chapters SET seat = ${orNull(seat)} WHERE member_id = ${id} AND chapter_id = ${chapter}`;
  done();
}

export async function setPaymentStatus(form: FormData) {
  await requireAdmin();
  const id = Number(clean(form.get("id")));
  const status = clean(form.get("payment_status"));
  if (!PAYMENT_STATUSES.includes(status as PaymentStatus)) return;
  await sql`UPDATE members SET payment_status = ${status} WHERE id = ${id}`;
  done();
}

export async function recordPayment(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const id = Number(clean(form.get("id")));
  const dollars = Number(clean(form.get("amount")).replace(/[$,]/g, ""));
  if (!id || !Number.isFinite(dollars) || dollars <= 0) return { error: "Enter the amount paid." };
  const paidOn = clean(form.get("paid_on"));
  await sql`
    INSERT INTO payments (member_id, amount_cents, paid_on, method, note, recorded_by)
    VALUES (${id}, ${Math.round(dollars * 100)}, ${/^\d{4}-\d{2}-\d{2}$/.test(paidOn) ? paidOn : new Date().toISOString().slice(0, 10)},
            ${clean(form.get("method")) || "other"}, ${orNull(clean(form.get("note")))}, ${me.id})`;
  done();
  return { ok: "Payment recorded." };
}

export async function deletePayment(form: FormData) {
  await requireAdmin();
  await sql`DELETE FROM payments WHERE id = ${Number(clean(form.get("id")))} AND square_invoice_id IS NULL`;
  done();
}

export async function setRole(form: FormData) {
  await requireAdmin();
  const id = Number(clean(form.get("id")));
  const role = clean(form.get("role"));
  if (!["member", "leader", "admin"].includes(role)) return;
  await sql`UPDATE members SET role = ${role} WHERE id = ${id}`;
  done();
}

/** Admin: add a member to another chapter, or take them out of one. */
export async function addToChapter(form: FormData) {
  await requireAdmin();
  const id = Number(clean(form.get("id")));
  const chapter = clean(form.get("chapter"));
  if (!chapters.some((c) => c.id === chapter)) return;
  await sql`INSERT INTO member_chapters (member_id, chapter_id) VALUES (${id}, ${chapter}) ON CONFLICT DO NOTHING`;
  done();
}

export async function removeFromChapter(form: FormData) {
  await requireAdmin();
  const id = Number(clean(form.get("id")));
  const chapter = clean(form.get("chapter"));
  const count = await sql<{ n: number }>`SELECT count(*)::int AS n FROM member_chapters WHERE member_id = ${id}`;
  if ((count[0]?.n ?? 0) <= 1) return; // everyone keeps at least one chapter
  await sql`DELETE FROM member_chapters WHERE member_id = ${id} AND chapter_id = ${chapter}`;
  await sql`
    UPDATE members SET chapter_id = (SELECT chapter_id FROM member_chapters WHERE member_id = ${id} ORDER BY joined_on LIMIT 1)
    WHERE id = ${id} AND chapter_id = ${chapter}`;
  done();
}

/* ---------- Meetings, check-in, guests ---------- */

export async function saveMeeting(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireLeader();
  const meetsOn = clean(form.get("meets_on"));
  const title = clean(form.get("title"));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meetsOn) || !title) return { error: "A date and a title are required." };
  await sql`
    INSERT INTO meetings (chapter_id, meets_on, title, focus, summary, prep, cancelled)
    VALUES (${me.chapter_id}, ${meetsOn}, ${title}, ${orNull(clean(form.get("focus")))}, ${orNull(clean(form.get("summary")))},
            ${orNull(clean(form.get("prep")))}, ${form.get("cancelled") === "on"})
    ON CONFLICT (chapter_id, meets_on) DO UPDATE SET
      title = EXCLUDED.title, focus = EXCLUDED.focus, summary = EXCLUDED.summary,
      prep = EXCLUDED.prep, cancelled = EXCLUDED.cancelled`;
  done();
  return { ok: "Meeting saved." };
}

async function meetingInMyChapter(meetingId: number, chapterId: string) {
  const r = await sql`SELECT 1 FROM meetings WHERE id = ${meetingId} AND chapter_id = ${chapterId}`;
  return r.length > 0;
}

export async function checkIn(form: FormData) {
  const me = await requireLeader();
  const meetingId = Number(clean(form.get("meeting")));
  const memberId = Number(clean(form.get("member")));
  const present = clean(form.get("present")) === "1";
  if (!(await meetingInMyChapter(meetingId, me.chapter_id))) return;
  await sql`
    INSERT INTO attendance (meeting_id, member_id, present) VALUES (${meetingId}, ${memberId}, ${present})
    ON CONFLICT (meeting_id, member_id) DO UPDATE SET present = EXCLUDED.present, recorded_at = now()`;
  done();
}

export async function registerGuest(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireLeader();
  const meetingId = Number(clean(form.get("meeting")));
  if (!(await meetingInMyChapter(meetingId, me.chapter_id))) return { error: "Pick the meeting." };

  let guestId = Number(clean(form.get("guest")));
  if (!guestId) {
    const name = clean(form.get("name"));
    if (!name) return { error: "Add the guest’s name, or pick a returning guest." };
    const invitedBy = Number(clean(form.get("invited_by"))) || null;
    const rows = await sql<{ id: number }>`
      INSERT INTO guests (chapter_id, name, email, phone, business, invited_by, notes)
      VALUES (${me.chapter_id}, ${name}, ${orNull(clean(form.get("email")))}, ${orNull(clean(form.get("phone")))},
              ${orNull(clean(form.get("business")))}, ${invitedBy}, ${orNull(clean(form.get("notes")))})
      RETURNING id`;
    guestId = rows[0].id;
  }
  await sql`INSERT INTO guest_visits (guest_id, meeting_id) VALUES (${guestId}, ${meetingId}) ON CONFLICT DO NOTHING`;
  done();
  return { ok: "Guest checked in." };
}

export async function removeGuestVisit(form: FormData) {
  const me = await requireLeader();
  const meetingId = Number(clean(form.get("meeting")));
  const guestId = Number(clean(form.get("guest")));
  if (!(await meetingInMyChapter(meetingId, me.chapter_id))) return;
  await sql`DELETE FROM guest_visits WHERE guest_id = ${guestId} AND meeting_id = ${meetingId}`;
  done();
}

/* ---------- Posts: announcements, events, giveback, news ---------- */

export async function savePost(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireLeader();
  const kind = clean(form.get("kind"));
  const title = clean(form.get("title"));
  const body = clean(form.get("body"));
  if (!["announcement", "event", "giveback", "news"].includes(kind)) return { error: "Pick a type." };
  if (!title || !body) return { error: "A title and a message are required." };
  const eventOn = clean(form.get("event_on"));
  // "All chapters" is for admins; leaders post to their own chapter.
  const scope = me.role === "admin" && clean(form.get("scope")) === "all" ? null : me.chapter_id;
  await sql`
    INSERT INTO posts (chapter_id, kind, title, body, event_on, location, link, posted_by, pinned)
    VALUES (${scope}, ${kind}, ${title}, ${body}, ${/^\d{4}-\d{2}-\d{2}$/.test(eventOn) ? eventOn : null},
            ${orNull(clean(form.get("location")))}, ${orNull(clean(form.get("link")))}, ${me.id}, ${form.get("pinned") === "on"})`;
  done();
  return { ok: "Posted." };
}

export async function deletePost(form: FormData) {
  const me = await requireLeader();
  const id = Number(clean(form.get("id")));
  await sql`DELETE FROM posts WHERE id = ${id} AND (chapter_id = ${me.chapter_id} OR ${me.role === "admin"})`;
  done();
}

/* ---------- This month's book ---------- */

const urlOrNull = (v: string) => (/^https?:\/\//i.test(v) ? v : null);

export async function saveBook(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireLeader();
  const title = clean(form.get("title"));
  const month = clean(form.get("month"));
  if (!title || !month) return { error: "A title and a month are required." };
  const discussOn = clean(form.get("discuss_on"));
  const summary = Number(clean(form.get("summary"))) || null;
  const scope = me.role === "admin" && clean(form.get("scope")) === "all" ? null : me.chapter_id;
  await sql`
    INSERT INTO books (chapter_id, month, title, author, discuss_on, why, kindle_url, paperback_url, audible_url, summary_material_id)
    VALUES (${scope}, ${month}, ${title}, ${orNull(clean(form.get("author")))},
            ${/^\d{4}-\d{2}-\d{2}$/.test(discussOn) ? discussOn : null}, ${orNull(clean(form.get("why")))},
            ${urlOrNull(clean(form.get("kindle_url")))}, ${urlOrNull(clean(form.get("paperback_url")))},
            ${urlOrNull(clean(form.get("audible_url")))}, ${summary})`;
  done();
  return { ok: "Book of the month saved." };
}

/* ---------- Materials ---------- */

const MAX_UPLOAD = 4 * 1024 * 1024; // Vercel caps a request body at 4.5 MB.

export async function uploadMaterial(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireLeader();
  const file = form.get("file");
  const title = clean(form.get("title"));
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file." };
  if (file.size > MAX_UPLOAD) return { error: "That file is over 4 MB. Compress the PDF and try again." };
  if (!title) return { error: "Give it a title." };
  const audience = form.getAll("audience").map(String).filter((a) => a === "all" || a === "leaders" || seatNames.includes(a));
  if (!audience.length) return { error: "Pick who should see it." };
  const scope = me.role === "admin" && clean(form.get("scope")) === "all" ? null : me.chapter_id;
  const buf = Buffer.from(await file.arrayBuffer());
  await sql`
    INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, note, size_bytes, content, uploaded_by)
    VALUES (${title}, ${file.name}, ${file.type || "application/octet-stream"}, ${audience}, ${scope},
            ${orNull(clean(form.get("month")))}, ${orNull(clean(form.get("note")))}, ${buf.length}, ${buf}, ${me.id})`;
  done();
  return { ok: "Uploaded." };
}

export async function deleteMaterial(form: FormData) {
  const me = await requireLeader();
  const id = Number(clean(form.get("id")));
  await sql`DELETE FROM materials WHERE id = ${id} AND (chapter_id = ${me.chapter_id} OR ${me.role === "admin"})`;
  done();
}

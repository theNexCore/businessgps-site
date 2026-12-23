"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { sql, PAYMENT_STATUSES, type PaymentStatus } from "./db";
import { requireAdmin, requireLeader } from "./dal";
import { seatNames } from "./seats";
import { chapters } from "@/data/chapters";
import { guessFromFilename } from "./smart-upload";
import { squareLocationId, squarePlan, startSubscription } from "./square";
import { bookMonthKey, monthLabel, todayCentral } from "./queries";
import { routeNotice, sendEmail } from "./notify";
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
  const isAdmin = me.role === "admin";
  if (existing[0]) {
    if (!isAdmin) {
      // Leaders can't add on their own: an admin approves it.
      await sql`INSERT INTO chapter_add_requests (member_id, chapter_id, requested_by) VALUES (${existing[0].id}, ${me.chapter_id}, ${me.id})
                ON CONFLICT (member_id, chapter_id) DO NOTHING`;
      await routeNotice({ source: "chapter-add-request", _subject: `Approval needed: ${email} added to a chapter by ${me.name}`, email, chapter: me.chapter_id, requested_by: me.name }).catch(() => undefined);
      done();
      return { ok: "Sent to BusinessGPS for approval. They’ll be added once it’s approved." };
    }
    await sql`INSERT INTO member_chapters (member_id, chapter_id) VALUES (${existing[0].id}, ${me.chapter_id}) ON CONFLICT DO NOTHING`;
    done();
    return { ok: "They already had an account, so they’re now in this chapter too." };
  }
  await sql`
    WITH m AS (
      INSERT INTO members (email, name, business, phone, chapter_id, status)
      VALUES (${email}, ${`${first} ${last}`}, ${orNull(clean(form.get("business")))}, ${orNull(clean(form.get("phone")))}, ${me.chapter_id}, ${isAdmin ? "active" : "pending"})
      RETURNING id, chapter_id
    )
    INSERT INTO member_chapters (member_id, chapter_id) SELECT id, chapter_id FROM m`;
  done();
  if (!isAdmin) {
    await routeNotice({ source: "member-add-request", _subject: `Approval needed: ${first} ${last} added by ${me.name}`, name: `${first} ${last}`, email, chapter: me.chapter_id, requested_by: me.name }).catch(() => undefined);
    return { ok: `Sent to BusinessGPS for approval. ${first} goes on the roster once it’s approved.` };
  }
  return { ok: `${first} is on the roster. When they sign up with ${email}, it links to this account.` };
}

export async function setMemberStatus(form: FormData) {
  const me = await requireLeader();
  const id = Number(clean(form.get("id")));
  const status = clean(form.get("status"));
  if (!["active", "inactive", "pending", "denied"].includes(status)) return;
  // Only admins can deactivate. A leader's click becomes a request that an admin approves.
  if (status === "inactive" && me.role !== "admin") {
    const rows = await sql<{ name: string }>`
      UPDATE members SET deactivate_requested_by = ${me.id}, deactivate_requested_at = now()
      WHERE id = ${id} AND status = 'active'
        AND EXISTS (SELECT 1 FROM member_chapters WHERE member_id = ${id} AND chapter_id = ${me.chapter_id})
      RETURNING name`;
    if (rows[0]) await routeNotice({ source: "deactivation-request", _subject: `Deactivation request: ${rows[0].name} (asked by ${me.name})`,
      member: rows[0].name, requested_by: me.name, review: "https://www.ourbizgps.com/members/lead" }).catch(() => undefined);
    done();
    return;
  }
  // Approving or denying a new account is admin-only.
  if ((status === "active" || status === "denied") && me.role !== "admin") return;
  const denied = status === "denied";
  const before = (await sql<{ status: string; name: string; email: string; password_hash: string | null }>`SELECT status, name, email, password_hash FROM members WHERE id = ${id}`)[0];
  const rows = await sql<{ id: number }>`
    UPDATE members SET status = ${status},
      denied_reason = CASE WHEN ${denied} THEN ${orNull(clean(form.get("reason")))} ELSE NULL END,
      denied_by = CASE WHEN ${denied} THEN ${me.id}::int ELSE NULL END,
      denied_at = CASE WHEN ${denied} THEN now() ELSE NULL END,
      deactivate_requested_by = NULL, deactivate_requested_at = NULL
    WHERE id = ${id}
      AND (${me.role === "admin"} OR EXISTS (SELECT 1 FROM member_chapters WHERE member_id = ${id} AND chapter_id = ${me.chapter_id}))
    RETURNING id`;
  // Approved: tell them they can sign in.
  if (rows.length && before?.status === "pending" && status === "active") {
    await sendEmail({
      to: before.email,
      subject: "You’re approved: welcome to BusinessGPS",
      text: [
        `Hi ${before.name.split(" ")[0]},`,
        "",
        "Your BusinessGPS membership has been approved. Here's what to do next:",
        "",
        before.password_hash
          ? "1. Sign in at https://www.ourbizgps.com/login with the email and password you signed up with."
          : `1. Create your password at https://www.ourbizgps.com/signup using this email (${before.email}), then sign in.`,
        "2. Start your membership: go to Profile and add your card. Square is the only way we take membership payments.",
        "3. Finish your profile: your business, your industry and what a great referral looks like for you. Members find you by industry.",
        "4. Check Home before each meeting for this week's work and the book of the month.",
        "5. Give, log and ask for referrals under Referrals & Wins.",
        "",
        "Questions? Reply to this email or write join@ourbizgps.com.",
        "BusinessGPS",
      ].join("\n"),
    });
  }
  done();
}

export async function setSeat(form: FormData) {
  const me = await requireLeader();
  const id = Number(clean(form.get("id")));
  // One or more seats; the first is their main seat.
  const seats = [...new Set(form.getAll("seat").map((v) => String(v).trim()).filter((v) => seatNames.includes(v)))];
  // Seats belong to a chapter. Admins can set seats in any chapter; leaders only in the one they're viewing.
  const requested = clean(form.get("chapter"));
  const chapter = me.role === "admin" && requested ? requested : me.chapter_id;
  // One person per seat per chapter, so clear whoever held each seat first.
  for (const seat of seats) {
    await sql`UPDATE member_chapters SET seat = NULL WHERE chapter_id = ${chapter} AND seat = ${seat} AND member_id <> ${id}`;
    await sql`UPDATE member_chapters SET extra_seats = array_remove(extra_seats, ${seat}) WHERE chapter_id = ${chapter} AND member_id <> ${id}`;
  }
  await sql`UPDATE member_chapters SET seat = ${seats[0] ?? null}, extra_seats = ${seats.slice(1)}::text[] WHERE member_id = ${id} AND chapter_id = ${chapter}`;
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

/**
 * Admin: move a chapter from pre-launch to launched. Everyone who paid their first month
 * before launch is covered for the launch month; their monthly billing starts one month
 * after launch day.
 */
export async function launchChapter(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const chapter = clean(form.get("chapter"));
  if (!chapters.some((c) => c.id === chapter)) return { error: "Unknown chapter." };
  if (clean(form.get("undo")) === "1") {
    await sql`UPDATE chapter_status SET status = 'pre-launch', launched_on = NULL WHERE chapter_id = ${chapter}`;
    done();
    return { ok: "Back to pre-launch. No one was refunded or cancelled." };
  }
  await sql`
    INSERT INTO chapter_status (chapter_id, status, launched_on) VALUES (${chapter}, 'launched', CURRENT_DATE)
    ON CONFLICT (chapter_id) DO UPDATE SET status = 'launched', launched_on = CURRENT_DATE`;
  // Its "Launch Phase" meetings switch to the curriculum from next month on.
  await (await import("./queries")).ensureRecurringMeetings(chapter, true).catch(() => {});
  const waiting = await sql<{ id: number; name: string; square_customer_id: string; square_card_id: string }>`
    SELECT id, name, square_customer_id, square_card_id FROM members
    WHERE chapter_id = ${chapter} AND payment_status = 'waiting' AND square_card_id IS NOT NULL AND square_subscription_id IS NULL`;
  const [plan, locationId] = await Promise.all([squarePlan(), squareLocationId()]);
  const [ly, lm, ld] = todayCentral().split("-").map(Number);
  const startOn = new Date(Date.UTC(ly, lm, ld)).toISOString().slice(0, 10); // one month after launch
  if (waiting.length && (!plan || !locationId)) return { error: "Launched, but Square billing isn’t set up, so no one was charged." };
  const failed: string[] = [];
  for (const w of waiting) {
    try {
      const sub = await startSubscription(w.square_customer_id, w.square_card_id, plan!, locationId!, startOn);
      await sql`UPDATE members SET square_subscription_id = ${sub.id}, payment_status = 'current', paid_through = ${startOn} WHERE id = ${w.id}`;
    } catch {
      failed.push(w.name);
    }
  }
  done();
  const started = waiting.length - failed.length;
  return failed.length
    ? { error: `Launched. Started ${started} membership(s); these need attention: ${failed.join(", ")}.` }
    : { ok: `Launched. ${started} prepaid member${started === 1 ? "" : "s"} will be billed monthly starting ${startOn}.` };
}

/* ---------- Meetings, check-in, guests ---------- */

export async function saveMeeting(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireLeader();
  const meetsOn = clean(form.get("meets_on"));
  const title = clean(form.get("title"));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meetsOn) || !title) return { error: "A date and a title are required." };
  // Saves to the chapter being viewed; admins can pick any chapter, leaders only their own.
  const asked = clean(form.get("chapter"));
  const chapterId = asked && (me.role === "admin" || asked === me.chapter_id) ? asked : me.chapter_id;
  await sql`
    INSERT INTO meetings (chapter_id, meets_on, title, focus, summary, prep, cancelled, week)
    VALUES (${chapterId}, ${meetsOn}, ${title}, ${orNull(clean(form.get("focus")))}, ${orNull(clean(form.get("summary")))},
            ${orNull(clean(form.get("prep")))}, ${form.get("cancelled") === "on"},
            ${orNull(clean(form.get("week"))) ? Number(clean(form.get("week"))) : null})
    ON CONFLICT (chapter_id, meets_on) DO UPDATE SET
      title = EXCLUDED.title, focus = EXCLUDED.focus, summary = EXCLUDED.summary,
      prep = EXCLUDED.prep, cancelled = EXCLUDED.cancelled, week = EXCLUDED.week`;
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
  let crm: Record<string, string> | undefined;
  // Anyone declined for membership in any chapter can't visit as a guest anywhere.
  const known = guestId ? (await sql<{ name: string; email: string | null; phone: string | null }>`SELECT name, email, phone FROM guests WHERE id = ${guestId}`)[0] : null;
  {
    const email = (known ? known.email ?? "" : clean(form.get("email"))).toLowerCase();
    const phoneDigits = (known ? known.phone ?? "" : clean(form.get("phone"))).replace(/\D/g, "").slice(-10);
    const nameLower = (known ? known.name : clean(form.get("name"))).toLowerCase();
    const blocked = await sql<{ name: string }>`
      SELECT name FROM members WHERE status = 'denied' AND (
        (${email} <> '' AND lower(email) = ${email}) OR
        (${phoneDigits} <> '' AND right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10) = ${phoneDigits}) OR
        lower(name) = ${nameLower})`;
    if (blocked[0]) return { error: `Stop: ${blocked[0].name} was declined for BusinessGPS membership and can’t attend as a guest. Talk to an admin.` };
  }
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
    const meeting = await sql<{ meets_on: string }>`SELECT meets_on FROM meetings WHERE id = ${meetingId}`;
    const inviter = invitedBy ? await sql<{ name: string }>`SELECT name FROM members WHERE id = ${invitedBy}` : [];
    crm = {
      source: "guest-check-in",
      _subject: "BusinessGPS guest check-in",
      name,
      email: clean(form.get("email")),
      mobile: clean(form.get("phone")),
      business: clean(form.get("business")),
      chapter: chapters.find((c) => c.id === me.chapter_id)?.name ?? me.chapter_id,
      visited: meeting[0]?.meets_on ?? "",
      invited_by: inviter[0]?.name ?? "",
      checked_in_by: me.name,
    };
  }
  await sql`INSERT INTO guest_visits (guest_id, meeting_id) VALUES (${guestId}, ${meetingId}) ON CONFLICT DO NOTHING`;
  done();
  return { ok: "Guest checked in.", crm: await routeNotice(crm) };
}

export async function removeGuestVisit(form: FormData) {
  const me = await requireLeader();
  const meetingId = Number(clean(form.get("meeting")));
  const guestId = Number(clean(form.get("guest")));
  if (!(await meetingInMyChapter(meetingId, me.chapter_id))) return;
  await sql`DELETE FROM guest_visits WHERE guest_id = ${guestId} AND meeting_id = ${meetingId}`;
  done();
}

export async function addSpotlight(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireLeader();
  const meetingId = Number(clean(form.get("meeting")));
  const memberId = Number(clean(form.get("member")));
  if (!(await meetingInMyChapter(meetingId, me.chapter_id))) return { error: "Pick the meeting." };
  if (!memberId) return { error: "Pick the member." };
  const format = clean(form.get("format"));
  await sql`
    INSERT INTO spotlights (meeting_id, member_id, format) VALUES (${meetingId}, ${memberId}, ${orNull(format)})
    ON CONFLICT (meeting_id, member_id) DO UPDATE SET format = EXCLUDED.format`;
  done();
  return { ok: "Spotlight scheduled." };
}

export async function removeSpotlight(form: FormData) {
  const me = await requireLeader();
  const meetingId = Number(clean(form.get("meeting")));
  if (!(await meetingInMyChapter(meetingId, me.chapter_id))) return;
  await sql`DELETE FROM spotlights WHERE meeting_id = ${meetingId} AND member_id = ${Number(clean(form.get("member")))}`;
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
  const me = await requireAdmin();
  const title = clean(form.get("title"));
  const key = clean(form.get("month"));
  if (!title || !/^\d{4}-\d{2}$/.test(key)) return { error: "A title and a month are required." };
  const month = monthLabel(key);
  const discussOn = clean(form.get("discuss_on"));
  const summary = Number(clean(form.get("summary"))) || null;
  // Admins set the book for every chapter at once (same as Plan a month's uploads).
  const scope = me.role === "admin" ? null : me.chapter_id;
  // Each month holds one book. Changing a month that already has one takes a deliberate tick.
  const existing = (await sql<{ id: number; month: string; title: string }>`
    SELECT id, month, title FROM books WHERE chapter_id IS NOT DISTINCT FROM ${scope}`)
    .filter((b) => bookMonthKey(b.month) === key);
  if (existing.length && form.get("replace") !== "on")
    return { error: `${month} already has “${existing[0].title}”. Tick “Replace it” to change it.` };
  if (existing.length) await sql`DELETE FROM books WHERE id = ANY(${existing.map((b) => b.id)}::int[])`;
  await sql`
    INSERT INTO books (chapter_id, month, title, author, discuss_on, why, kindle_url, paperback_url, audible_url, summary_material_id)
    VALUES (${scope}, ${month}, ${title}, ${orNull(clean(form.get("author")))},
            ${/^\d{4}-\d{2}-\d{2}$/.test(discussOn) ? discussOn : null}, ${orNull(clean(form.get("why")))},
            ${urlOrNull(clean(form.get("kindle_url")))}, ${urlOrNull(clean(form.get("paperback_url")))},
            ${urlOrNull(clean(form.get("audible_url")))}, ${summary})`;
  done();
  return { ok: `${month} book saved.` };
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
  const meetingId = Number(clean(form.get("meeting"))) || null;
  if (meetingId && !(await meetingInMyChapter(meetingId, me.chapter_id))) return { error: "Pick a meeting in this chapter." };
  const buf = Buffer.from(await file.arrayBuffer());
  await sql`
    INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, note, size_bytes, content, uploaded_by, meeting_id)
    VALUES (${title}, ${file.name}, ${file.type || "application/octet-stream"}, ${audience}, ${meetingId ? me.chapter_id : scope},
            ${orNull(clean(form.get("month")))}, ${orNull(clean(form.get("note")))}, ${buf.length}, ${buf}, ${me.id}, ${meetingId})`;
  done();
  return { ok: "Uploaded." };
}

/** One file from the bulk uploader: placed by its file name (see smart-upload.ts). */
export async function uploadSmart(form: FormData): Promise<{ ok?: string; error?: string }> {
  const me = await requireLeader();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Empty file." };
  if (file.size > MAX_UPLOAD) return { error: "Over 4 MB. Compress it and try again." };
  const g = guessFromFilename(file.name, todayCentral());
  let meetingId: number | null = null;
  let label = g.month ?? "no week";
  if (g.date) {
    const m = await sql<{ id: number; title: string }>`SELECT id, title FROM meetings WHERE chapter_id = ${me.chapter_id} AND meets_on = ${g.date}`;
    if (!m[0]) return { error: `No meeting on ${g.date} in this chapter. Add the meeting first.` };
    meetingId = m[0].id;
    label = `${g.date} · ${m[0].title}`;
  }
  const buf = Buffer.from(await file.arrayBuffer());
  await sql`
    INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, size_bytes, content, uploaded_by, meeting_id)
    VALUES (${g.title}, ${file.name}, ${file.type || "application/octet-stream"}, ${g.audience}, ${me.chapter_id},
            ${g.month}, ${buf.length}, ${buf}, ${me.id}, ${meetingId})`;
  done();
  return { ok: `${label} · ${g.audience[0] === "all" ? "every member" : "leaders only"}` };
}

export async function deleteMaterial(form: FormData) {
  const me = await requireLeader();
  const id = Number(clean(form.get("id")));
  await sql`DELETE FROM materials WHERE id = ${id} AND (chapter_id = ${me.chapter_id} OR ${me.role === "admin"})`;
  done();
}

/**
 * Records a large file the browser already uploaded to private Blob storage (see /members/upload).
 * With book_month set, the file also becomes that month's book audio.
 */
export async function registerBlobUpload(input: {
  url: string; filename: string; title: string; audience: string; month?: string; meetingId?: number; bookMonth?: string;
}): Promise<{ ok?: string; error?: string }> {
  const me = await requireLeader();
  const { head } = await import("@vercel/blob");
  let info: { size: number; contentType: string };
  try { info = await head(input.url); } catch { return { error: "That upload didn’t finish. Try again." }; }
  const title = input.title.trim() || input.filename;
  const audience = input.audience === "leaders" ? ["leaders"] : ["all"];
  const meetingId = input.meetingId && (await meetingInMyChapter(input.meetingId, me.chapter_id)) ? input.meetingId : null;
  const month = input.bookMonth && /^\d{4}-\d{2}$/.test(input.bookMonth) ? monthLabel(input.bookMonth) : orNull(input.month?.trim() ?? "");
  const [row] = await sql<{ id: number }>`
    INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, size_bytes, content, blob_url, uploaded_by, meeting_id)
    VALUES (${title}, ${input.filename}, ${info.contentType}, ${audience}, ${me.chapter_id}, ${month}, ${info.size}, NULL, ${input.url}, ${me.id}, ${meetingId})
    RETURNING id`;
  if (input.bookMonth) {
    const books = await sql<{ id: number; month: string; chapter_id: string | null }>`
      SELECT id, month, chapter_id FROM books WHERE chapter_id = ${me.chapter_id} OR chapter_id IS NULL ORDER BY (chapter_id IS NULL), created_at DESC`;
    const book = books.find((b) => bookMonthKey(b.month) === input.bookMonth);
    if (!book) return { error: `Saved the file, but ${monthLabel(input.bookMonth)} has no book yet to attach it to.` };
    await sql`UPDATE books SET audio_material_id = ${row.id} WHERE id = ${book.id}`;
  }
  done();
  return { ok: input.bookMonth ? "Audio added to the book." : "Uploaded." };
}

/** Saves the written summary for a month's book and starts the two audio versions (man's and woman's voice). */
export async function saveBookSummary(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireLeader();
  const id = Number(clean(form.get("book")));
  let text = clean(form.get("summary_text"));
  // A summary document (PDF, Word or text) can be uploaded instead of pasted.
  const doc = form.get("summary_doc");
  if (doc instanceof File && doc.size > 0) {
    if (doc.size > MAX_UPLOAD) return { error: "That document is over 4 MB. Paste the text instead." };
    const buf = new Uint8Array(await doc.arrayBuffer());
    const name = doc.name.toLowerCase();
    try {
      if (name.endsWith(".pdf")) {
        const { extractText, getDocumentProxy } = await import("unpdf");
        const { text: pages } = await extractText(await getDocumentProxy(buf), { mergePages: false });
        text = (pages as string[]).map((p) => p.replace(/[ \t]+\n/g, "\n").trim()).join("\n\n");
      } else if (name.endsWith(".docx")) {
        const mammoth = await import("mammoth");
        text = (await mammoth.extractRawText({ buffer: Buffer.from(buf) })).value;
      } else if (name.endsWith(".txt") || name.endsWith(".md")) {
        text = new TextDecoder().decode(buf);
      } else return { error: "Use a PDF, Word (.docx) or text file." };
    } catch {
      return { error: "Couldn’t read that document. Paste the text instead." };
    }
    text = text.replace(/\n{3,}/g, "\n\n").trim();
  }
  if (text.length < 200) return { error: "Paste the full summary (at least a few paragraphs)." };
  if (text.length > 40000) return { error: "That’s longer than a summary should be. Keep it under about 6,000 words." };
  const rows = await sql<{ id: number }>`
    UPDATE books SET summary_text = ${text}, audio_status = 'queued', audio_error = NULL,
      audio_material_id = NULL, audio_alt_material_id = NULL
    WHERE id = ${id} AND (chapter_id = ${me.chapter_id} OR (chapter_id IS NULL AND ${me.role === "admin"}))
      AND coalesce(audio_status, '') <> 'making' -- a second click while recording doesn't start a second recording
    RETURNING id`;
  if (!rows.length) {
    const busy = await sql`SELECT 1 FROM books WHERE id = ${id} AND audio_status = 'making'`;
    return { error: busy.length ? "The audio is already being made. Give it a few minutes, then refresh." : "Couldn’t find that book." };
  }
  const { generateBookAudio } = await import("./book-audio");
  after(() => generateBookAudio(id));
  done();
  return { ok: "Saved. Both audio versions are being made now; refresh in a few minutes." };
}

const SLOTS = {
  "book-summary": { audience: ["all"], label: "Book summary" },
  packet: { audience: ["all"], label: "Month at a glance" },
  "spotlight-teaser": { audience: ["all"], label: "Spotlight materials" }, // standing doc, not tied to a month
  handout: { audience: ["all"], label: "Additional docs" }, // optional, for everybody
  // Weekly leadership docs (each week of the month).
  cover: { audience: ["leaders"], label: "Cover sheet · Week at a glance" },
  facilitator: { audience: ["Chapter Lead"], label: "Facilitator's guide" },
  welcome: { audience: ["leaders"], label: "Welcome" },
  intro: { audience: ["Chapter Lead", "Chapter Coach"], label: "Introduction" },
  teachable: { audience: ["Chapter Coach", "Chapter Lead"], label: "Coach's teachable point" },
  centerpiece: { audience: ["Chapter Lead"], label: "Centerpiece" },
  clock: { audience: ["Chapter Lead", "Chapter Coach", "Keeper of the Clock"], label: "Keeper of the Clock guide" },
  close: { audience: ["leaders"], label: "Close" },
} as const;
type Slot = keyof typeof SLOTS;

/**
 * One named upload in Plan a month's checklist. Uploading into a filled slot replaces it.
 * book-summary also becomes the book's "Read our summary" file.
 */
export async function uploadSlot(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const slot = clean(form.get("slot")) as Slot;
  const cfg = SLOTS[slot];
  if (!cfg) return { error: "Unknown upload." };
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file." };
  if (file.size > MAX_UPLOAD) return { error: "That file is over 4 MB. Compress the PDF and try again." };
  const key = clean(form.get("month"));
  if (!/^\d{4}-\d{2}$/.test(key)) return { error: "Missing month." };
  const month = monthLabel(key);
  const week = Number(clean(form.get("week"))) || null;
  if (slot !== "book-summary" && slot !== "packet" && slot !== "spotlight-teaser" && !(week && week >= 1 && week <= 5)) return { error: "Missing week." };
  // Admins plan for every chapter at once (the same month everywhere); a chapter leader's upload is for their chapter.
  const scope = me.role === "admin" ? null : me.chapter_id;
  const bookId = Number(clean(form.get("book"))) || null;
  const standing = slot === "spotlight-teaser";
  const title = clean(form.get("title")) || (standing ? cfg.label : week ? `${cfg.label} · ${month.split(" ")[0]}, week ${week}` : `${cfg.label} · ${month}`);
  const buf = Buffer.from(await file.arrayBuffer());
  // Uploading into a filled slot replaces it.
  const monthOrNull = standing ? null : month;
  await sql`DELETE FROM materials WHERE slot = ${slot} AND month IS NOT DISTINCT FROM ${monthOrNull} AND week IS NOT DISTINCT FROM ${week}
            AND chapter_id IS NOT DISTINCT FROM ${scope}`;
  const [row] = await sql<{ id: number }>`
    INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, week, size_bytes, content, uploaded_by, slot)
    VALUES (${title}, ${file.name}, ${file.type || "application/octet-stream"}, ${[...cfg.audience]}, ${scope},
            ${monthOrNull}, ${week}, ${buf.length}, ${buf}, ${me.id}, ${slot})
    RETURNING id`;
  if (slot === "book-summary" && bookId)
    await sql`UPDATE books SET summary_material_id = ${row.id} WHERE id = ${bookId} AND (chapter_id = ${me.chapter_id} OR (chapter_id IS NULL AND ${me.role === "admin"}))`;
  done();
  return { ok: `${cfg.label} uploaded${scope ? "" : " for every chapter"}.` };
}

/**
 * Mark a slot as not applicable (no file needed). Stores a sentinel row so the
 * checklist turns green and the upload row shows an N/A badge.
 */
export async function markSlotNA(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const slot = clean(form.get("slot")) as Slot;
  const cfg = SLOTS[slot];
  if (!cfg) return { error: "Unknown slot." };
  const key = clean(form.get("month"));
  if (!/^\d{4}-\d{2}$/.test(key)) return { error: "Missing month." };
  const month = monthLabel(key);
  const week = Number(clean(form.get("week"))) || null;
  const scope = me.role === "admin" ? null : me.chapter_id;
  await sql`DELETE FROM materials WHERE slot = ${slot} AND month = ${month} AND week IS NOT DISTINCT FROM ${week}
            AND chapter_id IS NOT DISTINCT FROM ${scope}`;
  await sql`
    INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, week, size_bytes, content, uploaded_by, slot)
    VALUES (${"N/A"}, ${"__na__"}, ${"application/octet-stream"}, ${[...cfg.audience]}, ${scope},
            ${month}, ${week}, ${0}, ${Buffer.alloc(0)}, ${me.id}, ${slot})`;
  done();
  return { ok: "Marked N/A." };
}

/**
 * Remove an N/A marker so a file can be uploaded instead.
 */
export async function unmarkSlotNA(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const slot = clean(form.get("slot")) as Slot;
  if (!SLOTS[slot]) return { error: "Unknown slot." };
  const key = clean(form.get("month"));
  if (!/^\d{4}-\d{2}$/.test(key)) return { error: "Missing month." };
  const month = monthLabel(key);
  const week = Number(clean(form.get("week"))) || null;
  const scope = me.role === "admin" ? null : me.chapter_id;
  await sql`DELETE FROM materials WHERE slot = ${slot} AND month = ${month} AND week IS NOT DISTINCT FROM ${week}
            AND chapter_id IS NOT DISTINCT FROM ${scope} AND filename = ${"__na__"}`;
  done();
  return { ok: "Cleared." };
}

// ── Event submissions ─────────────────────────────────────────────────────────

export async function approveEvent(form: FormData) {
  await requireLeader();
  const id = Number(clean(form.get("id")));
  if (!id) return;
  await sql`UPDATE meetings SET status = 'approved' WHERE id = ${id}`;
  done();
}

export async function rejectEvent(form: FormData) {
  await requireLeader();
  const id = Number(clean(form.get("id")));
  if (!id) return;
  await sql`DELETE FROM meetings WHERE id = ${id} AND status = 'pending'`;
  done();
}


/** Admin turns down a leader's deactivation request; the member stays active. */
export async function rejectDeactivation(form: FormData) {
  await requireAdmin();
  const id = Number(clean(form.get("id")));
  await sql`UPDATE members SET deactivate_requested_by = NULL, deactivate_requested_at = NULL WHERE id = ${id}`;
  done();
}


/** Admin approves or turns down a leader's request to add an existing member to their chapter. */
export async function decideChapterAdd(form: FormData) {
  await requireAdmin();
  const id = Number(clean(form.get("id")));
  const chapter = clean(form.get("chapter"));
  if (clean(form.get("decision")) === "approve")
    await sql`INSERT INTO member_chapters (member_id, chapter_id) VALUES (${id}, ${chapter}) ON CONFLICT DO NOTHING`;
  await sql`DELETE FROM chapter_add_requests WHERE member_id = ${id} AND chapter_id = ${chapter}`;
  done();
}

const DOC_KINDS = ["member-expectations", "leadership-expectations"] as const;

/** A member's signed expectations sheet (photo or PDF), uploaded by them or an admin. Replaces any earlier one. */
export async function uploadMemberDoc(form: FormData): Promise<{ ok?: string; error?: string }> {
  const { requireMember } = await import("./dal");
  const me = await requireMember();
  const id = Number(clean(form.get("id")));
  if (me.role !== "admin" && me.id !== id) return { error: "You can only upload your own." }; // members upload their own; admins anyone's
  const kind = clean(form.get("kind"));
  if (!id || !(DOC_KINDS as readonly string[]).includes(kind)) return { error: "Unknown document." };
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file or take a photo." };
  if (file.size > MAX_UPLOAD) return { error: "That file is over 4 MB." };
  const buf = Buffer.from(await file.arrayBuffer());
  await sql`
    INSERT INTO member_docs (member_id, kind, filename, content_type, size_bytes, content, uploaded_by)
    VALUES (${id}, ${kind}, ${file.name || `${kind}.jpg`}, ${file.type || "application/octet-stream"}, ${buf.length}, ${buf}, ${me.id})
    ON CONFLICT (member_id, kind) DO UPDATE SET filename = EXCLUDED.filename, content_type = EXCLUDED.content_type,
      size_bytes = EXCLUDED.size_bytes, content = EXCLUDED.content, uploaded_by = EXCLUDED.uploaded_by, uploaded_at = now()`;
  done();
  return { ok: "Saved." };
}

/**
 * A standing reference doc for Materials (expectations, role descriptions). The kind is worked out
 * from the file name, e.g. "BusinessGPS - Role 3 - Growth Keeper.pdf". Replaces the earlier copy.
 */
export async function uploadReferenceDoc(form: FormData): Promise<{ ok?: string; error?: string }> {
  const me = await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "No file." };
  if (file.size > MAX_UPLOAD) return { error: `${file.name} is over 4 MB.` };
  const name = file.name.replace(/\.[^.]+$/, "");
  const lower = name.toLowerCase();
  const { seatNames } = await import("./seats");
  let slot: string, title: string;
  // A chosen section wins; otherwise it's worked out from the file name.
  const section = clean(form.get("section"));
  if (section) {
    if (section === "ref-member") { slot = section; title = "Member Expectations"; }
    else if (section === "ref-leadership") { slot = section; title = "General Leadership Expectations"; }
    else if (section.startsWith("ref-role:") && seatNames.includes(section.slice(9))) { slot = "ref-role"; title = section.slice(9); }
    else if (section === "spotlight-teaser") { slot = section; title = "Spotlight materials"; }
    else if (section === "ref-general") { slot = section; title = clean(form.get("title")) || name; }
    else return { error: "Pick a section." };
  } else if (lower.includes("member expectations")) { slot = "ref-member"; title = "Member Expectations"; }
  else if (lower.includes("leadership expectations")) { slot = "ref-leadership"; title = "General Leadership Expectations"; }
  else {
    const seat = seatNames.find((s) => lower.includes(s.toLowerCase()));
    if (!seat || !/role\s*\d/.test(lower)) return { error: `Couldn’t tell what “${file.name}” is. Name it like “Role 3 - Growth Keeper”.` };
    slot = "ref-role"; title = seat;
  }
  const buf = Buffer.from(await file.arrayBuffer());
  // Each new upload is the next version, effective the day it's posted.
  const prev = (await sql<{ note: string | null }>`SELECT note FROM materials WHERE slot = ${slot} AND title = ${title} AND chapter_id IS NULL`)[0]?.note;
  const version = (Number(prev?.match(/Version (\d+)/)?.[1]) || 0) + 1;
  const effective = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "long", day: "numeric", year: "numeric" }).format(new Date());
  const note = `Version ${version} · Effective ${effective}`;
  await sql`DELETE FROM materials WHERE slot = ${slot} AND title = ${title} AND chapter_id IS NULL`;
  await sql`
    INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, week, size_bytes, content, uploaded_by, slot, note)
    VALUES (${title}, ${file.name}, ${file.type || "application/pdf"}, ${["all"]}, NULL, NULL, NULL, ${buf.length}, ${buf}, ${me.id}, ${slot}, ${note})`;
  done();
  return { ok: `${file.name} → ${slot === "ref-role" ? `role description: ${title}` : title} (${note})` };
}


/** A member e-signs an expectations sheet by typing their full name. */
export async function eSign(form: FormData): Promise<{ ok?: string; error?: string }> {
  const { requireMember } = await import("./dal");
  const me = await requireMember();
  const kind = clean(form.get("kind"));
  if (!(DOC_KINDS as readonly string[]).includes(kind)) return { error: "Unknown document." };
  const typed = clean(form.get("typed_name"));
  if (typed.length < 3) return { error: "Type your full name to sign." };
  if (form.get("agree") !== "on") return { error: "Check the box to confirm you’ve read it." };
  const slot = kind === "member-expectations" ? "ref-member" : "ref-leadership";
  const version = (await sql<{ note: string | null }>`SELECT note FROM materials WHERE slot = ${slot} AND chapter_id IS NULL ORDER BY uploaded_at DESC LIMIT 1`)[0]?.note ?? null;
  await sql`
    INSERT INTO member_signatures (member_id, kind, typed_name, doc_version) VALUES (${me.id}, ${kind}, ${typed}, ${version})
    ON CONFLICT (member_id, kind) DO UPDATE SET typed_name = EXCLUDED.typed_name, doc_version = EXCLUDED.doc_version, signed_at = now()`;
  done();
  return { ok: "Signed. Thank you." };
}


/** Admin posts a pop-up video (already uploaded to Blob) that shows at every login between two dates. */
export async function registerPopupVideo(input: { url: string; filename: string; title: string; starts: string; ends: string }): Promise<{ ok?: string; error?: string }> {
  const me = await requireAdmin();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.starts) || !/^\d{4}-\d{2}-\d{2}$/.test(input.ends) || input.ends < input.starts) return { error: "Pick a start date and an end date after it." };
  const { head } = await import("@vercel/blob");
  let info: { size: number; contentType: string };
  try { info = await head(input.url); } catch { return { error: "That upload didn’t finish. Try again." }; }
  const title = input.title.trim() || input.filename.replace(/\.[^.]+$/, "");
  const [row] = await sql<{ id: number }>`
    INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, size_bytes, content, blob_url, uploaded_by, slot)
    VALUES (${title}, ${input.filename}, ${info.contentType}, ${["all"]}, NULL, NULL, ${info.size}, NULL, ${input.url}, ${me.id}, 'video')
    RETURNING id`;
  await sql`INSERT INTO popup_videos (title, material_id, starts_on, ends_on) VALUES (${title}, ${row.id}, ${input.starts}, ${input.ends})`;
  done();
  return { ok: `Posted. It pops up at every login from ${input.starts} through ${input.ends}, then moves to Archived videos.` };
}


const SLOT_MAX = 20 * 1024 * 1024;

/**
 * Same as uploadSlot, for a file already uploaded straight to Blob storage from the browser
 * (so files up to 20 MB get past Vercel's 4.5 MB request limit).
 */
export async function registerSlotBlob(input: { url: string; filename: string; slot: string; month: string; week?: number | null; book?: number | null }): Promise<{ ok?: string; error?: string }> {
  const me = await requireAdmin();
  const slot = input.slot as Slot;
  const cfg = SLOTS[slot];
  if (!cfg) return { error: "Unknown upload." };
  if (!/^\d{4}-\d{2}$/.test(input.month)) return { error: "Missing month." };
  const { head, del } = await import("@vercel/blob");
  let info: { size: number; contentType: string };
  try { info = await head(input.url); } catch { return { error: "That upload didn’t finish. Try again." }; }
  if (info.size > SLOT_MAX) { await del(input.url).catch(() => {}); return { error: "That file is over 20 MB." }; }
  const month = monthLabel(input.month);
  const week = input.week || null;
  const standing = slot === "spotlight-teaser";
  if (slot !== "book-summary" && slot !== "packet" && !standing && !(week && week >= 1 && week <= 5)) return { error: "Missing week." };
  const title = standing ? cfg.label : week ? `${cfg.label} · ${month.split(" ")[0]}, week ${week}` : `${cfg.label} · ${month}`;
  const monthOrNull = standing ? null : month;
  // Replacing: remove the old row (and its stored file).
  const old = await sql<{ blob_url: string | null }>`
    DELETE FROM materials WHERE slot = ${slot} AND month IS NOT DISTINCT FROM ${monthOrNull} AND week IS NOT DISTINCT FROM ${week} AND chapter_id IS NULL
    RETURNING blob_url`;
  for (const o of old) if (o.blob_url) await del(o.blob_url).catch(() => {});
  const [row] = await sql<{ id: number }>`
    INSERT INTO materials (title, filename, content_type, audience, chapter_id, month, week, size_bytes, content, blob_url, uploaded_by, slot)
    VALUES (${title}, ${input.filename}, ${info.contentType}, ${[...cfg.audience]}, NULL, ${monthOrNull}, ${week}, ${info.size}, NULL, ${input.url}, ${me.id}, ${slot})
    RETURNING id`;
  if (slot === "book-summary" && input.book)
    await sql`UPDATE books SET summary_material_id = ${row.id} WHERE id = ${input.book} AND chapter_id IS NULL`;
  done();
  return { ok: `${cfg.label} uploaded for every chapter.` };
}

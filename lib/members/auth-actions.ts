"use server";

import { redirect } from "next/navigation";
import { sql } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { createSession, deleteSession } from "./session";
import { CHAPTER_COOKIE, requireMember } from "./dal";
import { cookies } from "next/headers";
import { routeNotice, sendEmail } from "./notify";

/** Sign-up received: approval comes next. */
function received(first: string, email: string, chapterName: string) {
  return sendEmail({
    to: email,
    subject: "We got your BusinessGPS sign-up",
    text: `Hi ${first},\n\nThanks for signing up for BusinessGPS (${chapterName}).\n\nBusinessGPS is by approval. A chapter leader will review your sign-up, and you'll get a notice by email once your membership has been approved. You won't be able to sign in until then.\n\nQuestions? Reply to this email or write join@ourbizgps.com.\nBusinessGPS`,
  });
}
import { chapters, chapterSelectLabel } from "@/data/chapters";

/** crm: when set, the browser also sends these fields to the site's Formspree form, which feeds the NexCore CRM. */
export type FormState = { error?: string; ok?: string; crm?: Record<string, string> } | undefined;

const clean = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = clean(form.get("email")).toLowerCase();
  const password = clean(form.get("password"));
  const next = clean(form.get("next"));
  if (!email || !password) return { error: "Enter your email and password." };

  const rows = await sql<{ id: number; role: "member" | "leader" | "admin"; status: string; password_hash: string | null }>`
    SELECT id, role, status, password_hash FROM members WHERE lower(email) = ${email}`;
  const m = rows[0];
  if (!m || !(await verifyPassword(password, m.password_hash))) {
    return { error: "That email and password don’t match." };
  }
  if (m.status === "pending") {
    return { error: "Your account is waiting for a chapter leader to approve it. You’ll be able to sign in once they do." };
  }
  if (m.status !== "active") return { error: "This account isn’t active. Talk to your Chapter Lead." };

  await createSession(m.id, m.role);
  redirect(next.startsWith("/members") ? next : "/members");
}

async function verifyRecaptcha(token: string): Promise<boolean> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) return true; // key not set yet — allow during setup
  if (!token) return false;
  try {
    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `secret=${encodeURIComponent(secret)}&response=${encodeURIComponent(token)}`,
    });
    const json = await res.json() as { success: boolean; score?: number };
    return json.success && (json.score ?? 1) >= 0.5;
  } catch {
    return false;
  }
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const recaptchaToken = clean(form.get("recaptcha_token"));
  if (!(await verifyRecaptcha(recaptchaToken))) {
    return { error: "We couldn't verify you're human. Please try again." };
  }

  const first = clean(form.get("first_name"));
  const last = clean(form.get("last_name"));
  const name = `${first} ${last}`.trim();
  const email = clean(form.get("email")).toLowerCase();
  const business = clean(form.get("business"));
  const phone = clean(form.get("phone"));
  const chapter = clean(form.get("chapter"));
  const password = clean(form.get("password"));
  const confirm = clean(form.get("confirm"));

  if (!first || !last || !email || !phone || !chapter || !password) return { error: "First name, last name, email, phone, chapter and password are required." };
  if (phone.replace(/\D/g, "").length < 10) return { error: "Add a phone number with area code." };
  if (!emailOk(email)) return { error: "That email doesn’t look right." };
  if (!chapters.some((c) => c.id === chapter)) return { error: "Pick your chapter." };
  if (password.length < 8) return { error: "Use at least 8 characters for your password." };
  if (password !== confirm) return { error: "The two passwords don’t match." };

  const existing = await sql<{ id: number; password_hash: string | null; status: string }>`
    SELECT id, password_hash, status FROM members WHERE lower(email) = ${email}`;
  if (existing[0]?.password_hash) return { error: "There’s already an account with that email. Try signing in." };
  const chapterName = chapters.find((c) => c.id === chapter)?.name ?? chapter;
  // Every sign-up is announced the same way the site's other forms are: Formspree → email → CRM.
  const crm = {
    source: "member-sign-up",
    _subject: `New BusinessGPS sign-up waiting for approval: ${name}`,
    name,
    email,
    mobile: phone,
    business,
    chapter: chapterName,
  };
  if (existing[0]) {
    // A leader already put them on the roster: this sign-up claims that account.
    await sql`
      UPDATE members SET password_hash = ${await hashPassword(password)}, name = ${name}, phone = ${phone},
        business = COALESCE(${business || null}, business)
      WHERE id = ${existing[0].id}`;
    await sql`INSERT INTO member_chapters (member_id, chapter_id) VALUES (${existing[0].id}, ${chapter}) ON CONFLICT DO NOTHING`;
    // A leader already put them on the roster, which counts as approval.
    if (existing[0].status === "active") return { ok: "You’re all set. Your chapter already added you, so sign in now with this email and password." };
    await received(first, email, chapterName);
    return { ok: "You’re signed up. A chapter leader will review your account, and you’ll get an email once your membership is approved.", crm: await routeNotice(crm) };
  }

  await sql`
    WITH m AS (
      INSERT INTO members (email, name, business, phone, chapter_id, password_hash, status)
      VALUES (${email}, ${name}, ${business || null}, ${phone}, ${chapter}, ${await hashPassword(password)}, 'pending')
      RETURNING id, chapter_id
    )
    INSERT INTO member_chapters (member_id, chapter_id) SELECT id, chapter_id FROM m`;
  await received(first, email, chapterName);
  return { ok: "You’re signed up. A chapter leader will review your account, and you’ll get an email once your membership is approved.", crm: await routeNotice(crm) };
}

/** Switch which of your chapters the back office shows. */
export async function switchChapter(form: FormData) {
  const me = await requireMember();
  const chapter = clean(form.get("chapter"));
  if (!me.chapters.some((c) => c.chapter_id === chapter)) return;
  (await cookies()).set(CHAPTER_COOKIE, chapter, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365, secure: process.env.NODE_ENV === "production" });
  redirect("/members");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireMember();
  const current = clean(form.get("current"));
  const password = clean(form.get("password"));
  const confirm = clean(form.get("confirm"));
  const rows = await sql<{ password_hash: string | null }>`SELECT password_hash FROM members WHERE id = ${me.id}`;
  if (!(await verifyPassword(current, rows[0]?.password_hash ?? null))) return { error: "Your current password isn’t right." };
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== confirm) return { error: "The two new passwords don’t match." };
  await sql`UPDATE members SET password_hash = ${await hashPassword(password)}, must_change_password = false WHERE id = ${me.id}`;
  return { ok: "Password changed." };
}

/**
 * The public membership application (Join page). Besides the email it already sends, it puts the
 * applicant on the site as a pending account so admins see it in Approvals. Once approved, they
 * create their password at /signup with the same email.
 */
export async function recordApplication(form: FormData): Promise<void> {
  const v = (k: string) => String(form.get(k) ?? "").trim().slice(0, 500);
  const email = v("email").toLowerCase();
  const name = v("name");
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return;
  const chapter = chapters.find((c) => chapterSelectLabel(c) === v("chapter") || c.id === v("chapter"));
  if (!chapter) return; // "Start your own" goes by email only
  const note = [`Applied ${new Date().toLocaleDateString("en-US", { timeZone: "America/Chicago" })}.`,
    v("referral") && `Referred by: ${v("referral")}.`, v("why") && `Why: ${v("why")}`].filter(Boolean).join(" ");
  await sql`
    WITH m AS (
      INSERT INTO members (email, name, business, phone, chapter_id, industry, bio, status)
      SELECT ${email}, ${name}, ${v("business") || null}, ${v("mobile") || null}, ${chapter.id}, ${v("industry") || null}, ${note}, 'pending'
      WHERE NOT EXISTS (SELECT 1 FROM members WHERE lower(email) = ${email})
      RETURNING id, chapter_id
    )
    INSERT INTO member_chapters (member_id, chapter_id) SELECT id, chapter_id FROM m`.catch(() => {});
}

"use server";

import { revalidatePath } from "next/cache";
import { sql } from "./db";
import { requireMember } from "./dal";
import { sendEmail } from "./notify";
import type { FormState } from "./auth-actions";

const clean = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
const orNull = (v: string) => (v ? v : null);

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireMember();
  const name = clean(form.get("name"));
  if (!name) return { error: "Your name can’t be blank." };
  let website = clean(form.get("website"));
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
  await sql`
    UPDATE members SET
      name = ${name},
      business = ${orNull(clean(form.get("business")))},
      industry = ${orNull(clean(form.get("industry")))},
      phone = ${orNull(clean(form.get("phone")))},
      website = ${orNull(website)},
      bio = ${orNull(clean(form.get("bio")))},
      ideal_referral = ${orNull(clean(form.get("ideal_referral")))}
    WHERE id = ${me.id}`;
  revalidatePath("/members", "layout");
  return { ok: "Profile saved." };
}

export async function savePhotoUrl(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireMember();
  const url = clean(form.get("photo_url"));
  if (!url) return { error: "No URL provided." };
  await sql`UPDATE members SET photo_url = ${url} WHERE id = ${me.id}`;
  revalidatePath("/members", "layout");
  return { ok: "Photo saved." };
}

export async function addWin(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireMember();
  const body = clean(form.get("body"));
  if (!body) return { error: "Tell us the win." };
  if (body.length > 1000) return { error: "Keep it under 1,000 characters." };
  await sql`INSERT INTO wins (member_id, chapter_id, body) VALUES (${me.id}, ${me.chapter_id}, ${body})`;
  revalidatePath("/members", "layout");
  return { ok: "Win posted. Nice." };
}

/**
 * direction "give": I have a referral FOR another member.
 * direction "got":  I received a referral FROM another member.
 */
export async function logReferral(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireMember();
  const direction = clean(form.get("direction"));
  const other = Number(clean(form.get("member")));
  const contact = clean(form.get("contact_name"));
  if (!other || other === me.id) return { error: "Pick the member." };
  if (!contact) return { error: "Who is the referral? Add a name." };

  const ok = await sql`SELECT 1 FROM members m WHERE m.id = ${other} AND m.status = 'active'`;
  if (!ok.length) return { error: "Pick a member from the list." };

  const notes = clean(form.get("notes"));
  const dollars = Number(clean(form.get("value")).replace(/[$,]/g, ""));
  const cents = Number.isFinite(dollars) && dollars > 0 ? Math.round(dollars * 100) : null;
  if (!notes && !cents) return { error: direction === "got" ? "Add what the referral was for, or a dollar amount." : "Add what they need." };

  const from = direction === "got" ? other : me.id;
  const to = direction === "got" ? me.id : other;
  await sql`
    INSERT INTO referrals (from_member, to_member, contact_name, contact_info, notes, value_cents)
    VALUES (${from}, ${to}, ${contact}, ${orNull(clean(form.get("contact_info")))}, ${orNull(notes)}, ${cents})`;
  if (direction !== "got") {
    const [to_] = await sql<{ name: string; email: string }>`SELECT name, email FROM members WHERE id = ${to}`;
    if (to_) await sendEmail({
      to: to_.email,
      replyTo: me.email,
      subject: `${me.name} sent you a referral`,
      text: `Hi ${to_.name.split(" ")[0]},\n\n${me.name} sent you a referral through BusinessGPS.\n\nWho: ${contact}${clean(form.get("contact_info")) ? `\nHow to reach them: ${clean(form.get("contact_info"))}` : ""}${notes ? `\nWhat they need: ${notes}` : ""}\n\nSee it and update its status:\nhttps://www.ourbizgps.com/members/referrals?tab=got\n\nReply to this email to reach ${me.name.split(" ")[0]}.`,
    });
  }
  revalidatePath("/members", "layout");
  return { ok: direction === "got" ? "Referral logged. Thank them at the next meeting." : "Referral sent. They’ll see it in their back office." };
}

export async function updateReferral(form: FormData) {
  const me = await requireMember();
  const id = Number(clean(form.get("id")));
  const status = clean(form.get("status"));
  if (!["new", "contacted", "won", "not a fit"].includes(status)) return;
  const dollars = Number(clean(form.get("value")).replace(/[$,]/g, ""));
  const cents = Number.isFinite(dollars) && dollars > 0 ? Math.round(dollars * 100) : null;
  // Only the member who received the referral updates its outcome.
  await sql`
    UPDATE referrals SET status = ${status}, value_cents = COALESCE(${cents}, value_cents), updated_at = now()
    WHERE id = ${id} AND to_member = ${me.id}`;
  revalidatePath("/members", "layout");
}

/** "Need a referral": ask every BusinessGPS member for someone or something. */
export async function postNeed(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireMember();
  const need = clean(form.get("need"));
  if (!need) return { error: "Tell everyone what you need." };
  if (need.length > 200) return { error: "Keep the headline under 200 characters." };
  await sql`INSERT INTO referral_needs (member_id, chapter_id, need, details)
            VALUES (${me.id}, ${me.chapter_id}, ${need}, ${orNull(clean(form.get("details")).slice(0, 1000))})`;
  revalidatePath("/members", "layout");
  return { ok: "Posted. Every BusinessGPS member can see it now." };
}

export async function closeNeed(form: FormData) {
  const me = await requireMember();
  const id = Number(clean(form.get("id")));
  await sql`UPDATE referral_needs SET closed = true WHERE id = ${id} AND member_id = ${me.id}`;
  revalidatePath("/members", "layout");
}

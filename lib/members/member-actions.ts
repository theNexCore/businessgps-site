"use server";

import { revalidatePath } from "next/cache";
import { sql } from "./db";
import { requireMember } from "./dal";
import type { FormState } from "./auth-actions";
import { EVENT_TYPES, type EventType } from "./event-types";

function clean(v: FormDataEntryValue | null): string {
  return typeof v === "string" ? v.trim() : "";
}

export async function submitEvent(_: { ok?: string; error?: string } | undefined, form: FormData): Promise<{ ok?: string; error?: string }> {
  const me = await requireMember();
  const meetsOn = clean(form.get("meets_on"));
  const title = clean(form.get("title"));
  const eventType = clean(form.get("event_type")) as EventType;
  const description = clean(form.get("description"));
  const location = clean(form.get("location"));

  if (!/^\d{4}-\d{2}-\d{2}$/.test(meetsOn)) return { error: "A valid date is required." };
  if (!title) return { error: "A title is required." };
  if (!EVENT_TYPES.includes(eventType as EventType)) return { error: "Pick an event type." };

  await sql`
    INSERT INTO meetings (chapter_id, meets_on, title, event_type, description, location, status, created_by, cancelled, submitted_at)
    VALUES (${me.chapter_id}, ${meetsOn}, ${title}, ${eventType}, ${description || null}, ${location || null},
            'pending', ${me.id}, false, now())`;

  revalidatePath("/members/lead");
  return { ok: "Event submitted! Chapter leadership will review it." };
}

/** A member picks the format for their own upcoming spotlight. */
export async function chooseSpotlightFormat(form: FormData): Promise<void> {
  const me = await requireMember();
  const format = clean(form.get("format"));
  const { SPOTLIGHT_FORMATS } = await import("./seats");
  if (!(SPOTLIGHT_FORMATS as readonly string[]).includes(format)) return;
  await sql`
    UPDATE spotlights s SET format = ${format}
    FROM meetings mt
    WHERE s.meeting_id = mt.id AND s.member_id = ${me.id}
      AND mt.meets_on >= (now() AT TIME ZONE 'America/Chicago')::date AND NOT mt.cancelled
      AND mt.meets_on = (SELECT min(m2.meets_on) FROM spotlights s2 JOIN meetings m2 ON m2.id = s2.meeting_id
                         WHERE s2.member_id = ${me.id} AND m2.meets_on >= (now() AT TIME ZONE 'America/Chicago')::date AND NOT m2.cancelled)`;
  revalidatePath("/members", "layout");
}

/** A seat holder confirms they've read their role. */
export async function acknowledgeSeat(form: FormData): Promise<void> {
  const me = await requireMember();
  const seat = clean(form.get("seat"));
  await sql`UPDATE member_chapters SET seat_acknowledged = ${seat} WHERE member_id = ${me.id} AND chapter_id = ${me.chapter_id}`;
  revalidatePath("/members", "layout");
}

/* ---------- Chapter feed: wins, questions and leadership announcements ---------- */

export async function postToFeed(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireMember();
  const body = String(form.get("body") ?? "").trim().slice(0, 2000);
  const parent = Number(form.get("parent") ?? 0) || null;
  let kind = String(form.get("kind") ?? "win");
  if (!["win", "question", "announcement"].includes(kind)) kind = "win";
  const leader = me.role !== "member" || !!me.seat || !!me.seats?.length;
  if (kind === "announcement" && !leader) return { error: "Only chapter leadership can post announcements." };
  if (!body) return { error: "Write something first." };
  if (parent) {
    // A reply: it belongs to the same chapter as the post it answers.
    const p = await sql<{ chapter_id: string; kind: string }>`SELECT chapter_id, kind FROM feed_posts WHERE id = ${parent} AND parent_id IS NULL`;
    if (!p[0] || p[0].chapter_id !== me.chapter_id) return { error: "That post isn't in your chapter." };
    await sql`INSERT INTO feed_posts (chapter_id, member_id, kind, body, parent_id) VALUES (${me.chapter_id}, ${me.id}, ${p[0].kind}, ${body}, ${parent})`;
  } else {
    await sql`INSERT INTO feed_posts (chapter_id, member_id, kind, body) VALUES (${me.chapter_id}, ${me.id}, ${kind}, ${body})`;
  }
  // Your own post doesn't pop up for you.
  await sql`UPDATE member_chapters SET feed_seen_at = now() WHERE member_id = ${me.id} AND chapter_id = ${me.chapter_id}`;
  revalidatePath("/members/feed");
  return { ok: parent ? "Reply posted." : "Posted to the chapter." };
}

export async function deleteFeedPost(form: FormData) {
  const me = await requireMember();
  const id = Number(form.get("id"));
  await sql`DELETE FROM feed_posts WHERE id = ${id} AND (member_id = ${me.id} OR ${me.role === "admin"}
    OR (${me.role !== "member"} AND chapter_id = ${me.chapter_id}))`;
  revalidatePath("/members/feed");
}

export async function markFeedSeen() {
  const me = await requireMember();
  await sql`UPDATE member_chapters SET feed_seen_at = now() WHERE member_id = ${me.id} AND chapter_id = ${me.chapter_id}`;
}

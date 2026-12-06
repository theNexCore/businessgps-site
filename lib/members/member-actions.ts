"use server";

import { revalidatePath } from "next/cache";
import { sql } from "./db";
import { requireMember } from "./dal";

function clean(v: FormDataEntryValue | null): string {
  return typeof v === "string" ? v.trim() : "";
}

export const EVENT_TYPES = [
  "Special Event",
  "Social Event",
  "Member Event",
  "Leadership Meeting",
  "Makeup Meeting",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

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

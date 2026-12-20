import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql, type Member } from "./db";
import { SESSION_COOKIE, decodeSession } from "./session";
import { chapters } from "@/data/chapters";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());

/**
 * The one place that decides who is signed in. Every member page and action
 * calls one of these; the proxy redirect is only a convenience.
 */
export const currentMember = cache(async (): Promise<Member | null> => {
  const session = decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const rows = await sql<Omit<Member, "chapters" | "seat" | "joined_on">>`
    SELECT id, email, name, business, industry, phone, website, bio, ideal_referral, chapter_id, role, status, must_change_password, payment_status, paid_through
    FROM members WHERE id = ${session.id} AND status = 'active'`;
  const base = rows[0];
  if (!base) return null;
  const memberships = (await sql<{ chapter_id: string; seat: string | null; extra_seats: string[]; joined_on: string }>`
    SELECT chapter_id, seat, extra_seats, joined_on FROM member_chapters WHERE member_id = ${base.id} ORDER BY joined_on`)
    .map((x) => ({ ...x, seats: [x.seat, ...(x.extra_seats ?? [])].filter((s): s is string => !!s) }));
  // Admins can view every chapter, whether or not they belong to it.
  const viewable =
    base.role === "admin"
      ? chapters.map((c) => memberships.find((x) => x.chapter_id === c.id) ?? { chapter_id: c.id, seat: null, extra_seats: [], seats: [], joined_on: today() })
      : memberships;
  // The chapter being viewed: the one picked in the switcher, else the home chapter.
  const picked = (await cookies()).get(CHAPTER_COOKIE)?.value;
  const active =
    viewable.find((c) => c.chapter_id === picked) ??
    memberships.find((c) => c.chapter_id === base.chapter_id) ??
    memberships[0];
  return {
    ...base,
    chapter_id: active?.chapter_id ?? base.chapter_id,
    seat: active?.seat ?? null,
    seats: active?.seats ?? [],
    joined_on: active?.joined_on ?? new Date().toISOString().slice(0, 10),
    chapters: viewable.map(({ chapter_id, seat, seats }) => ({ chapter_id, seat, seats })),
  };
});

export const CHAPTER_COOKIE = "bgps_chapter";

export async function requireMember(): Promise<Member> {
  const m = await currentMember();
  if (!m) redirect("/login");
  return m;
}

/** Leadership tools: admins, anyone flagged leader, or anyone holding a seat in the chapter they are viewing. */
export const isLeader = (m: Member) => m.role !== "member" || !!m.seat || !!m.seats?.length;

export async function requireLeader(): Promise<Member> {
  const m = await requireMember();
  if (!isLeader(m)) redirect("/members");
  return m;
}

export async function requireAdmin(): Promise<Member> {
  const m = await requireMember();
  if (m.role !== "admin") redirect("/members");
  return m;
}

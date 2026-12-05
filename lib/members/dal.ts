import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sqlRaw, MEMBER_COLUMNS, type Member } from "./db";
import { SESSION_COOKIE, decodeSession } from "./session";

/**
 * The one place that decides who is signed in. Every member page and action
 * calls one of these; the proxy redirect is only a convenience.
 */
export const currentMember = cache(async (): Promise<Member | null> => {
  const session = decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const rows = await sqlRaw<Member>(
    `SELECT ${MEMBER_COLUMNS} FROM members WHERE id = $1 AND status = 'active'`,
    [session.id],
  );
  return rows[0] ?? null;
});

export async function requireMember(): Promise<Member> {
  const m = await currentMember();
  if (!m) redirect("/login");
  return m;
}

export const isLeader = (m: Member) => m.role === "leader" || m.role === "admin";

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
